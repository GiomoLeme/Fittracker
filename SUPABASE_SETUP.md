# Guia rapido do Supabase

Siga estes passos uma vez para conectar o FitTrack Simples ao banco real.

## 1. Criar projeto

1. Acesse https://supabase.com
2. Entre na sua conta.
3. Clique em New project.
4. Escolha um nome, por exemplo `fittrack-simples`.
5. Crie uma senha do banco e guarde.
6. Escolha a regiao mais proxima.
7. Aguarde o projeto terminar de criar.

## 2. Desativar confirmacao de e-mail

Para facilitar os testes:

1. Va em Authentication.
2. Abra Providers.
3. Entre em Email.
4. Desative Confirm email ou Confirm email address.
5. Salve.

## 3. Criar tabelas

1. Va em SQL Editor.
2. Clique em New query.
3. Abra o arquivo `supabase/schema.sql` deste projeto.
4. Copie todo o conteudo.
5. Cole no SQL Editor.
6. Clique em Run.

Se aparecer uma mensagem de sucesso, o banco esta pronto.

## 4. Copiar e rotacionar chaves do projeto

1. Va em Project Settings.
2. Abra API.
3. Se alguma chave antiga ja foi exposta, rotacione a `anon public key`.
4. Copie:
   - Project URL.
   - anon public key rotacionada.

## 5. Criar `.env.local`

Na pasta `fittrack-simples`, crie um arquivo chamado `.env.local` com:

```bash
SUPABASE_URL=cole_a_project_url_aqui
SUPABASE_ANON_KEY=cole_a_anon_key_rotacionada_aqui
```

Nao use variaveis `NEXT_PUBLIC_*` para chaves. O frontend chama apenas as rotas `/api/*` do Next, e o servidor faz as chamadas ao Supabase.

Depois disso, reinicie o servidor:

```bash
npm.cmd run dev
```

## 6. Testar

1. Abra http://localhost:3000
2. Crie uma conta com e-mail e senha.
3. Escolha criar o treino ABCD padrao.
4. Teste marcar treino, criar metas e registrar medidas.
