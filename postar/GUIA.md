# Postar o jogo com online e propaganda

O site tem tudo no mesmo endereço: contra bots, no mesmo aparelho, online e anúncios do Google (AdSense).

O online precisa de algo que ligue os celulares. Há dois jeitos: o [Firebase](../firebase/GUIA.md), que funciona em qualquer hospedagem, ou o servidor do próprio jogo, que pede uma hospedagem de **Node.js**. Com o Firebase ligado, pule as partes sobre o Render e envie a pasta `site` para a hospedagem que preferir.

Para o servidor do próprio jogo: Hospedagem que só guarda arquivos também abre o jogo, mas sem o modo online. Este guia usa o [Render](https://render.com), que tem plano grátis para testar.

## 1. Monte o site

1. Instale o [Node.js](https://nodejs.org) (versão LTS).
2. Abra `config.json` no Bloco de Notas. Para testar antes de comprar um domínio, invente um nome e use o endereço grátis do Render:

   ```json
   {
     "dominio": "dono-da-ilha.onrender.com",
     "email": "contato@exemplo.com",
     "adsense": ""
   }
   ```

   O e-mail aparece na página de privacidade. Use um só para o jogo, não o seu pessoal.
3. Dê dois cliques em `MONTAR.bat`. Ele cria a pasta `site`, com o jogo e o servidor.

## 2. Coloque no ar

1. Crie uma conta no [GitHub](https://github.com) e um repositório novo.
2. No repositório, use **Add file > Upload files** e arraste **o conteúdo** da pasta `site` (o `package.json` precisa ficar na raiz).
3. Crie uma conta no Render, escolha **New > Web Service** e ligue o repositório.
4. Preencha:
   - **Name:** o mesmo nome que você pôs no `config.json`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
5. Quando terminar, abra o endereço no celular, crie uma sala e toque em **Convidar amigos**. O link já abre na sua sala.

Se o Render der outro endereço, troque no `config.json`, monte de novo e envie os arquivos outra vez.

## 3. Grátis ou pago?

| | Grátis | Pago (a partir de US$ 7 por mês) |
|---|---|---|
| Para quê | Testar com amigos | Divulgar para o público |
| Sem ninguém jogando por 15 minutos | Dorme, e o próximo visitante espera cerca de 1 minuto | Fica ligado |
| Reinício | Pode acontecer a qualquer hora | Só ao atualizar ou em manutenção |

O próprio Render pede para não usar o plano grátis em produção. Se o servidor reiniciar no meio de uma partida, os aparelhos se reconectam sozinhos em alguns segundos. Confira o preço no site antes de assinar.

## 4. Compre o domínio

O AdSense precisa de um site seu, e endereço emprestado (como `onrender.com`) costuma ser recusado.

1. Registre um nome, como `donodailha.com.br`, no [Registro.br](https://registro.br).
2. No Render, abra **Settings > Custom Domains**, adicione o domínio e siga o que ele pedir para configurar no Registro.br.
3. Troque o `dominio` no `config.json`, rode `MONTAR.bat` e envie os arquivos de novo.

## 5. Peça o AdSense

1. Crie a conta em [adsense.google.com](https://adsense.google.com). É preciso ter 18 anos; antes disso, um responsável pode abrir a conta dele.
2. Adicione o seu site. O Google mostra um código que começa com `ca-pub-`.
3. Copie esse código para `"adsense"` no `config.json`, rode `MONTAR.bat` e envie os arquivos de novo. Isso já coloca o código nas páginas, o `ads.txt` e o texto sobre cookies na privacidade.
4. No AdSense, peça a análise e espere a resposta.
5. Se o AdSense pedir, em "Privacidade e mensagens", ligue a mensagem de consentimento.

Os anúncios aparecem entre uma partida e outra, nos modos contra bots e no mesmo aparelho. A primeira partida da visita começa direto. No online não há anúncio, para não deixar a sala inteira esperando.

Eles usam o formato do Google para jogos (H5 Games Ads), que pode exigir uma liberação separada na sua conta. Enquanto ela não sai, o jogo funciona normalmente, só que sem esses anúncios.

## 6. Cuidados

- **Nunca clique nos seus anúncios** nem peça para amigos clicarem. A conta pode ser bloqueada.
- Enviar uma versão nova reinicia o servidor. Prefira um horário com pouca gente.
- Rode **uma instância só** do servidor: as salas ficam na memória dele.
- Não use "Monopoly", "Banco Imobiliário" nem outra marca no nome, na descrição ou na divulgação. A mecânica, os preços e a tabela de aluguel ainda lembram muito os jogos clássicos. Se o jogo crescer, converse com um advogado.

## E os portais de jogos?

O CrazyGames paga parte da propaganda e já tem público, mas exige versão em inglês e os anúncios dele, no lugar dos do Google. O jogo hoje só existe em português.
