# Controle Financeiro como app instalável (PWA)

Estes arquivos formam o app independente do Claude. Ele lê e grava na sua planilha do Google.

## 1. Criar o acesso do Google (uma vez, ~10 min)
1. Entre em https://console.cloud.google.com com a conta dona da planilha e crie um projeto (ex.: "Controle Financeiro").
2. Menu **APIs e serviços > Biblioteca**: procure **Google Sheets API** e clique em **Ativar**.
3. **APIs e serviços > Tela de permissão OAuth**: tipo **Externo**, nome do app "Controle Financeiro", seu e-mail em suporte e contato. Em **Público-alvo / Usuários de teste**, adicione o seu Gmail. Pode deixar o app em modo "Teste".
4. **APIs e serviços > Credenciais > Criar credenciais > ID do cliente OAuth**:
   - Tipo: **Aplicativo da Web**
   - **Origens JavaScript autorizadas**: `https://SEU-USUARIO.github.io` (só o domínio, sem barra no fim e sem o nome do repositório)
5. Copie o **ID do cliente** (termina em `.apps.googleusercontent.com`) e cole em `config.js`.

## 2. Publicar (GitHub Pages, gratuito)
1. Crie um repositório no GitHub (ex.: `financas`) e envie todos estes arquivos.
2. **Settings > Pages > Deploy from a branch > main / (root)**.
3. O app fica em `https://SEU-USUARIO.github.io/financas/`.

## 3. Instalar no celular
Abra o endereço no Chrome do Android, menu ⋮ e **Instalar app** (ou "Adicionar à tela inicial"). Ele abre em tela cheia, sem abas do navegador.
Na primeira abertura, toque em **Entrar com Google** e aceite o acesso à planilha.

## 4. Bloqueio por digital
No app, toque na engrenagem (canto superior direito) e em **Bloqueio por digital**. O celular pede a digital (ou o PIN) ao abrir e ao voltar depois de 30 segundos.

## Observações
- O código é público no GitHub, mas os dados não: só abrem com o login Google da conta dona da planilha.
- O bloqueio por digital trava a tela do app neste aparelho. Ele não criptografa os dados.
- Para ter um `.apk`, use https://www.pwabuilder.com com o endereço do app publicado.
