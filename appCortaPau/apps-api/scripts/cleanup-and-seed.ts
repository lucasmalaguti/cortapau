// apps-api/scripts/cleanup-and-seed.ts
import { PrismaClient, Categoria, Status } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // 1) Descobrir todos os usuários chamados "Lucas" (case-insensitive)
  const lucasUsers = await prisma.usuario.findMany({
    where: { nome: { equals: "Lucas", mode: "insensitive" } },
    select: { id: true, nome: true, email: true },
  });

  if (lucasUsers.length === 0) {
    console.log("Nenhum usuário chamado 'Lucas' encontrado. Nada para excluir.");
  } else {
    const ids = lucasUsers.map(u => u.id);
    // 2) Excluir TODAS as solicitações destes usuários
    const solicitacoesToDelete = await prisma.solicitacao.findMany({ where: { autorId: { in: ids } }, select: { id: true } });
    const solicitacaoIdsToDelete = solicitacoesToDelete.map(s => s.id);

    if (solicitacaoIdsToDelete.length > 0) {
      const delEventos = await prisma.evento.deleteMany({ where: { solicitacaoId: { in: solicitacaoIdsToDelete } } });
      console.log(`Eventos removidos: ${delEventos.count}`);

      const delImagens = await prisma.imagem.deleteMany({ where: { solicitacaoId: { in: solicitacaoIdsToDelete } } });
      console.log(`Imagens removidas: ${delImagens.count}`);
    }

    const del = await prisma.solicitacao.deleteMany({ where: { autorId: { in: ids } } });
    console.log(`Solicitações removidas do(s) usuário(s) 'Lucas': ${del.count}`);
  }

  // Vamos reaproveitar o 1º Lucas para criar dados (ou então o primeiro usuário existente)
  let authorId: string | null = lucasUsers[0]?.id ?? null;
  if (!authorId) {
    const anyUser = await prisma.usuario.findFirst({ select: { id: true, nome: true } });
    if (!anyUser) {
      throw new Error("Não há nenhum usuário na base para associar as solicitações de teste.");
    }
    authorId = anyUser.id;
    console.log(`Usando o usuário '${anyUser.nome}' como autor das seeds.`);
  } else {
    console.log(`Usando o usuário 'Lucas' (id=${authorId}) como autor das seeds.`);
  }

  // 3) Criar algumas solicitações “bem longe” (coordenadas distantes entre si)
  const seeds = [
    {
      titulo: "Risco elétrico próximo a estação",
      descricao: "Fiação exposta em poste.",
      categoria: Categoria.RISCO_ELETRICO,
      endereco: "Av. Paulista 1000, São Paulo - SP",
      lat: -23.563210, lng: -46.654250,
      status: Status.NOVA,
    },
    {
      titulo: "Dano ao patrimônio em praça",
      descricao: "Banco quebrado e iluminação danificada.",
      categoria: Categoria.DANO_PATRIMONIO,
      endereco: "Times Square, New York, USA",
      lat: 40.758000, lng: -73.985500,
      status: Status.NOVA,
    },
    {
      titulo: "Risco de quedas em ponte",
      descricao: "Guarda-corpo solto.",
      categoria: Categoria.RISCO_QUEDAS,
      endereco: "Tower Bridge, London, UK",
      lat: 51.505500, lng: -0.075400,
      status: Status.EM_ATENDIMENTO,
    },
    {
      titulo: "Outros - via pública",
      descricao: "Vazamento de água na via.",
      categoria: Categoria.OUTROS,
      endereco: "Praça do Comércio, Lisboa, PT",
      lat: 38.707750, lng: -9.136590,
      status: Status.NOVA,
    },
    {
      titulo: "Queda de árvore",
      descricao: "Árvore caída bloqueando calçada.",
      categoria: Categoria.DANO_PATRIMONIO,
      endereco: "Manaus - AM",
      lat: -3.1190275, lng: -60.0217314,
      status: Status.NOVA,
    },
  ];

  // 4) Inserir
  const created = await prisma.$transaction(
    seeds.map(s =>
      prisma.solicitacao.create({
        data: {
          titulo: s.titulo,
          descricao: s.descricao,
          categoria: s.categoria,
          endereco: s.endereco,
          lat: s.lat,
          lng: s.lng,
          status: s.status,
          autorId: authorId!,
        },
      })
    )
  );

  console.log(`Seeds criadas: ${created.length}`);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
