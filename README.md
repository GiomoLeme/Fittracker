# FitTrack Simples

App web para acompanhamento de academia com treinos, calendario, metas, graficos, dark mode e exportacao de dados.

## Stack

- Next.js
- TypeScript
- Tailwind CSS
- Supabase Auth e Database
- Recharts
- Vercel

## Setup local

1. Instale as dependencias, se ainda nao estiverem instaladas:

```bash
npm.cmd install
```

2. Crie um projeto no Supabase.

3. No Supabase, va em Authentication > Providers > Email e deixe a confirmacao de e-mail desativada para facilitar testes locais.

4. No Supabase SQL Editor, cole e execute o conteudo de:

```text
supabase/schema.sql
```

5. Copie `.env.example` para `.env.local` e preencha:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

6. Rode o servidor:

```bash
npm.cmd run dev
```

7. Abra:

```text
http://localhost:3000
```

## Scripts

```bash
npm.cmd run dev
npm.cmd run lint
npm.cmd run build
```

## Observacoes

- O treino ABCD padrao e apenas ponto de partida editavel, nao prescricao profissional.
- Cada usuario acessa apenas seus proprios dados por Row Level Security no Supabase.
- PWA/offline ficou fora desta primeira versao.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
