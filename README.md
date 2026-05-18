# Fittracker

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
