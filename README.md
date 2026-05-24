# Fittracker

Fittracker e um app web para acompanhamento de academia, criado como primeira versao de um projeto de aprendizado com IA aplicada ao desenvolvimento de software.

O projeto nasceu depois do curso da Alura **"Claude Code: criando sua primeira aplicacao"**. A ideia original veio desse contato com ferramentas de IA para programacao, mas esta versao foi desenvolvida com o apoio do **Codex**, usando o processo completo: definicao da ideia, levantamento de requisitos, PRD, implementacao, ajustes visuais, correcao de bugs, versionamento no GitHub e deploy na Vercel.

> Esta e uma primeira versao, feita principalmente para estudo, portfolio e pratica. A proposta foi aprender construindo um produto real, mesmo simples, em vez de apenas seguir exemplos isolados.

## Projeto Online

Acesse a versao publicada:

https://fittracker-snowy.vercel.app

## Objetivo

O Fittracker ajuda uma pessoa a organizar a rotina de treinos e acompanhar a propria constancia na academia. A ideia e registrar os dias treinados, visualizar o treino do dia, controlar metas simples e acompanhar alguns dados de evolucao.

Ele foi pensado primeiro para uso pessoal, mas tambem pode ser usado como demonstracao de portfolio por reunir varias partes importantes de uma aplicacao web moderna.

## Funcionalidades

- Login e cadastro com e-mail e senha usando Supabase Auth.
- Dashboard com treino do dia, resumo semanal e registro diario.
- Cadastro e edicao de treinos.
- Treino padrao ABCD para quem ainda nao tem uma ficha pronta.
- Cadastro de exercicios com musculo, series, repeticoes e carga.
- Sugestoes de substituicao de exercicios por grupo muscular.
- Registro de treino realizado no dia.
- Calendario com historico de treinos.
- Metas opcionais de frequencia, agua, cardio, peso, gordura e calorias.
- Graficos de evolucao usando Recharts.
- Perfil com peso, altura, IMC e percentual de gordura.
- Modo claro e modo escuro.
- Exportacao de dados em JSON e CSV.
- Layout responsivo para computador e celular.

## Stack

- **Next.js** com App Router.
- **TypeScript**.
- **Tailwind CSS**.
- **Supabase** para autenticacao e banco de dados.
- **Recharts** para graficos.
- **Lucide React** para icones.
- **Vercel** para deploy.
- **GitHub** para versionamento.

## O Que Eu Aprendi

Durante o desenvolvimento desta primeira versao, pratiquei conceitos importantes de criacao de produto e desenvolvimento web:

- transformar uma ideia inicial em requisitos mais claros;
- escrever um documento de definicao de projeto e um PRD;
- criar uma aplicacao Next.js com TypeScript;
- conectar autenticacao e banco real com Supabase;
- organizar tabelas com seguranca por usuario usando Row Level Security;
- pensar em responsividade para desktop e celular;
- melhorar interface a partir de feedback visual;
- corrigir bugs de estado, formularios e atualizacao de dados;
- preparar o projeto para GitHub e Vercel;
- usar IA como parceira de planejamento, desenvolvimento e revisao.

## Como Rodar Localmente

Clone o repositorio e instale as dependencias:

```bash
npm.cmd install
```

Crie um projeto no Supabase e execute o SQL de criacao do banco:

```text
supabase/schema.sql
```

Para facilitar testes locais, no Supabase va em **Authentication > Providers > Email** e deixe a confirmacao de e-mail desativada.

Depois, crie um arquivo `.env.local` na raiz do projeto com as variaveis server-side do Supabase:

```bash
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_ANON_KEY=sua-chave-anon-rotacionada
```

Se alguma chave ja foi exposta, rotacione a `anon key` em **Project Settings > API** no Supabase e atualize a variavel `SUPABASE_ANON_KEY`. O app nao usa `NEXT_PUBLIC_*` para chaves.

Inicie o projeto:

```bash
npm.cmd run dev
```

Abra no navegador:

```text
http://localhost:3000
```

## Scripts

```bash
npm.cmd run dev
npm.cmd run lint
npm.cmd run build
```

## Estrutura Principal

```text
src/app
src/components
src/lib
supabase/schema.sql
SUPABASE_SETUP.md
```

## Status

Primeira versao funcional publicada na Vercel.

Ainda existem varias melhorias possiveis para versoes futuras, como PWA/offline, testes automatizados, edicao mais avancada de rotina semanal, telas mais detalhadas de progresso e refinamentos visuais.

## Observacoes

- O arquivo `.env.local` nao deve ser enviado para o GitHub.
- As chaves do Supabase ficam apenas no servidor Next. A `service_role` nunca deve ser usada no frontend nem colocada neste app.
- As rotas publicas passam por rate limiting por IP e por usuario autenticado; em deploy multi-instancia, use um store compartilhado como Redis/Upstash no lugar do store em memoria.
- O treino padrao ABCD e apenas um ponto de partida editavel.
- O app nao substitui orientacao profissional de educacao fisica, saude ou nutricao.
