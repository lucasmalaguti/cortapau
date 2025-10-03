// apps-api/src/index.ts
import Fastify from "fastify";
import fastifyCors from "@fastify/cors";
import jwt from "fastify-jwt";
import { PrismaClient, Categoria, Status, Role } from "@prisma/client";
import { z } from "zod";
import argon2 from "argon2";

const BODY_LIMIT_MB = Number(process.env.BODY_LIMIT_MB || 10);
const app = Fastify({
  logger: { level: "info" },
  bodyLimit: BODY_LIMIT_MB * 1024 * 1024,
});
const prisma = new PrismaClient();

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------
async function auth(req: any, reply: any) {
  try {
    await req.jwtVerify();
  } catch {
    return reply.code(401).send({ error: "Unauthorized" });
  }
}
function requireRole(...roles: Role[]) {
  return async (req: any, reply: any) => {
    const r = req.user?.role as Role;
    if (!r || !roles.includes(r)) return reply.code(403).send({ error: "Forbidden" });
  };
}


app.setErrorHandler((err, req, reply) => {
  if ((err as any).code === "FST_ERR_CTP_BODY_TOO_LARGE" || err.statusCode === 413) {
    return reply.status(413).send({
      statusCode: 413,
      code: "FST_ERR_CTP_BODY_TOO_LARGE",
      error: "Payload Too Large",
      message: "Request body is too large",
    });
  }
  req.log.error(err);
  return reply.status(err.statusCode || 500).send({ error: "Internal Server Error" });
});

async function start() {
  // -----------------------------------------------------------------------------
  // Boot (plugins)
  // -----------------------------------------------------------------------------
  await prisma.$connect();
  await app.register(fastifyCors, { origin: true });

  app.register(jwt, {
    sign: { algorithm: "RS256" },
    secret: {
      private: Buffer.from(process.env.JWT_PRIVATE_KEY_BASE64!, "base64").toString(),
      public: Buffer.from(process.env.JWT_PUBLIC_KEY_BASE64!, "base64").toString(),
    },
  });

  // -----------------------------------------------------------------------------
  // Rotas
  // -----------------------------------------------------------------------------
  app.get("/health", async () => ({ ok: true }));

  // --- Auth ---
  app.post("/auth/register", async (req, reply) => {
    const Body = z.object({
      nome: z.string(),
      email: z.string().email(),
      senha: z.string().min(6),
    });
    const body = Body.parse((req as any).body);

    const exists = await prisma.usuario.findUnique({ where: { email: body.email } });
    if (exists) return reply.code(409).send({ error: "Email already registered" });

    const hash = await argon2.hash(body.senha);
    const user = await prisma.usuario.create({
      data: { nome: body.nome, email: body.email, hash, role: Role.USER },
    });

    return reply.code(201).send({ id: user.id, email: user.email });
  });

  app.post("/auth/login", async (req, reply) => {
    const Body = z.object({
      email: z.string().email(),
      senha: z.string(),
    });
    const body = Body.parse((req as any).body);

    const user = await prisma.usuario.findUnique({ where: { email: body.email } });
    if (!user) return reply.code(401).send({ error: "Invalid credentials" });

    const ok = await argon2.verify(user.hash, body.senha);
    if (!ok) return reply.code(401).send({ error: "Invalid credentials" });

    const accessToken = app.jwt.sign({ sub: user.id, role: user.role }, { expiresIn: "15m" });
    const refreshToken = app.jwt.sign({ sub: user.id, type: "refresh" }, { expiresIn: "7d" });

    return { accessToken, refreshToken, user: { id: user.id, nome: user.nome, role: user.role } };
  });

  // --- Solicitações ---
  app.post("/solicitacoes", { preValidation: [auth] }, async (req, reply) => {
    const Body = z.object({
      titulo: z.string().min(3),
      descricao: z.string().min(5),
      categoria: z.nativeEnum(Categoria),
      endereco: z.string().min(1),
      lat: z.number().optional(),
      lng: z.number().optional(),
      imagens: z.array(z.string()).max(5).optional(), // data URLs
    });
    const body = Body.parse((req as any).body);
    const userId = (req as any).user.sub as string;

    // Checagem aproximada de tamanho do base64
    if (body.imagens?.length) {
      const approxBytes = body.imagens.reduce((acc, s) => acc + Math.ceil((s.length * 3) / 4), 0);
      const limitBytes = BODY_LIMIT_MB * 1024 * 1024 - 50 * 1024;
      if (approxBytes > limitBytes) {
        return reply.status(413).send({
          statusCode: 413,
          code: "FST_ERR_CTP_BODY_TOO_LARGE",
          error: "Payload Too Large",
          message: "Request body is too large",
        });
      }
    }

    const created = await prisma.solicitacao.create({
      data: {
        titulo: body.titulo,
        descricao: body.descricao,
        categoria: body.categoria,
        endereco: body.endereco,
        lat: body.lat,
        lng: body.lng,
        autorId: userId,
      },
    });

    return reply.code(201).send(created);
  });

  app.get("/solicitacoes", async (req) => {
    const Q = z.object({
      status: z.nativeEnum(Status).optional(),
      categoria: z.nativeEnum(Categoria).optional(),
    });
    const parsed = Q.safeParse((req as any).query);
    const where: any = {};
    if (parsed.success) {
      if (parsed.data.status) where.status = parsed.data.status;
      if (parsed.data.categoria) where.categoria = parsed.data.categoria;
    }
    const items = await prisma.solicitacao.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { autor: { select: { id: true, nome: true } } },
    });
    return { items };
  });

  app.get("/solicitacoes/:id", async (req, reply) => {
    const P = z.object({ id: z.string() });
    const { id } = P.parse((req as any).params);

    const item = await prisma.solicitacao.findUnique({
      where: { id },
      include: {
        autor: { select: { id: true, nome: true } },
        eventos: { orderBy: { createdAt: "desc" } },
        // inclua imagens aqui quando o relacionamento existir
      },
    });
    if (!item) return reply.code(404).send({ error: "Not found" });
    return item;
  });

  app.patch(
    "/solicitacoes/:id/status",
    { preValidation: [auth, requireRole(Role.OPERARIO, Role.ADMIN)] },
    async (req, reply) => {
      const P = z.object({ id: z.string() });
      const B = z.object({
        status: z.nativeEnum(Status),
        encaminhamento: z.enum(["Defesa Civil", "Bombeiros", "Companhia de Energia"]).optional(),
        descricao: z.string().optional(),
      });
      const { id } = P.parse((req as any).params);
      const body = B.parse((req as any).body);
      const userId = (req as any).user.sub as string;

      const atual = await prisma.solicitacao.findUnique({ where: { id } });
      if (!atual) return reply.code(404).send({ error: "Not found" });

      const updated = await prisma.solicitacao.update({
        where: { id },
        data: { status: body.status },
      });

      await prisma.evento.create({
        data: {
          solicitacaoId: id,
          tipo: body.encaminhamento ? "ENCAMINHAMENTO" : "STATUS",
          descricao: body.descricao,
          de: atual.status,
          para: body.status,
          encaminhamento: body.encaminhamento,
          autorId: userId,
        },
      });

      return updated;
    }
  );

  // -----------------------------------------------------------------------------
  // EXCLUIR (apenas autor ou ADMIN)
  // -----------------------------------------------------------------------------
  app.delete(
  "/solicitacoes/:id",
  { preValidation: [auth] },
  async (req: any, reply) => {
    const P = z.object({ id: z.string() });
    const { id } = P.parse(req.params);
    const userId = req.user?.sub as string;

    const item = await prisma.solicitacao.findUnique({ where: { id } });
    if (!item) return reply.code(404).send({ error: "Not found" });

    // se quiser liberar também para ADMIN, cheque role:
    const role = req.user?.role as Role | undefined;
    const isAdmin = role === Role.ADMIN;
    if (!isAdmin && item.autorId !== userId) return reply.code(403).send({ error: "Forbidden" });

    if (item.autorId !== userId) {
      return reply.code(403).send({ error: "Forbidden" });
    }

    // apaga dependências (se existirem tabelas relacionadas)
    await prisma.evento.deleteMany({ where: { solicitacaoId: id } });
    await prisma.imagem?.deleteMany?.({ where: { solicitacaoId: id } }).catch(() => {});

    await prisma.solicitacao.delete({ where: { id } });

    return reply.send({ ok: true });
  }
);

  // -----------------------------------------------------------------------------
  // Diagnóstico de rotas e 404
  // -----------------------------------------------------------------------------
  app.ready(err => {
    if (err) app.log.error(err);
    app.log.info("\n" + app.printRoutes());
  });

  app.setNotFoundHandler((req, reply) => {
    req.log.warn({ url: req.url, method: req.method }, "Rota não encontrada");
    reply.code(404).send({ error: "Not found" });
  });

  // -----------------------------------------------------------------------------
  // Start
  // -----------------------------------------------------------------------------
  await app.listen({ host: "0.0.0.0", port: 3333 });
  app.log.info(`API on :3333 (bodyLimit ${BODY_LIMIT_MB}MB)`);
}

start().catch((e) => {
  app.log.error(e);
  process.exit(1);
});
