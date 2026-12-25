# Dono da Ilha

Jogo de tabuleiro de comprar e construir, com tema maranhense: compre cidades, feche conjuntos, construa casas e hotéis e quebre a banca dos amigos. Roda no navegador, no celular, tablet ou PC, sem instalar nada: é só abrir o `index.html`.

## Como jogar

- **Contra bots:** você contra até 7 bots.
- **No aparelho:** de 2 a 8 pessoas passando o mesmo celular.
- **Online:** cada um no seu celular (veja abaixo).

Com 6 jogadores ou mais, o tabuleiro cresce de 40 para 48 casas.

No menu há três tipos de partida: **Completa**, **Rápida** (até 20 rodadas, e quem fechar 3 conjuntos leva) e **Raiz** (sem as mecânicas extras). Cada regra também pode ser ligada ou desligada: Festas da rodada, Viagem, Missões secretas, Terceiro dado, Vitória relâmpago, Duelo rápido e Tomada de cidade.

São 12 peões, 16 visuais (4 deles com o meio do tabuleiro limpo), 6 mapas, frases para soltar durante a partida, gráfico do patrimônio no final e um álbum com 12 figurinhas.

## Postar com propaganda

O passo a passo está em [postar/GUIA.md](postar/GUIA.md). Em resumo: preencha `postar/config.json`, rode `postar/MONTAR.bat` e envie a pasta `site` para uma hospedagem de Node.js. Ela leva o jogo e o servidor das salas, então o online funciona no site. Sem o código do AdSense, o site sai sem propaganda.

## Online

O online precisa de um servidor que ligue os celulares entre si. Numa hospedagem que só guarda arquivos, o botão Online some. Há quatro caminhos:

- **Pelo Firebase:** funciona em qualquer hospedagem, até no GitHub Pages, sem servidor para ligar ([guia](firebase/GUIA.md)).
- **No seu site:** com a pasta `site` numa hospedagem de Node.js ([guia](postar/GUIA.md)). O botão "Convidar amigos" manda um link que já abre na sala.

- **Pelo Claude:** abrindo o jogo pelo link do artefato.
- **Pelo seu PC:** a pasta `servidor` tem um servidor pequeno em Node.js e usa o Cloudflare Tunnel para criar um link público grátis.
  1. Instale o [Node.js](https://nodejs.org) (versão LTS).
  2. No Windows, dê dois cliques em `servidor/INICIAR.bat`. No Linux ou Mac, rode `servidor/iniciar.sh`.
  3. Mande para os amigos o link `https://....trycloudflare.com` que aparece na janela.

Quem cria a sala roda a partida no próprio navegador. Os outros aparelhos só mandam pedidos de jogada, e o de quem criou confere cada um antes de aceitar. Se essa pessoa sair, outro jogador assume a mesa em alguns segundos; se um convidado cair, a mesa espera um minuto e meio. Ninguém joga por ninguém: quem não volta, ou toca em Sair da partida, deixa a mesa, e as propriedades dele voltam à venda.

Limite conhecido: cada missão secreta chega só ao aparelho do dono, mas quem está rodando a partida tem todas no próprio aparelho, e alguém com conhecimento técnico consegue ver.

## Organização do código

Sem etapa de build e sem dependências. Os arquivos de `js/` são scripts comuns, carregados na ordem do `index.html`.

| Onde | O que tem |
|---|---|
| `index.html` | Estrutura da página e ordem dos scripts |
| `css/themes.css` | Cores e paisagem de cada tema (para criar um tema, mexa aqui e na lista de `js/tela/skins.js`) |
| `css/` | `base`, `lobby` (menu), `board` (tabuleiro), `panel` (painel da vez), `modals` (janelas) e `tv` (tela grande) |
| `js/base/` | Dados das cidades e cartas, utilitários, estado da partida e som |
| `js/regras/` | Posse e aluguel, a vez, cartas, missões, festas, leilão, trocas, bots, relógio e começo da partida |
| `js/tela/` | Tabuleiro, painel, janelas, menu, paisagem, peões, temas, resultado, álbum, falas e botões |
| `js/online/` | Sala, resumo enviado pela rede, missões fechadas e troca de anfitrião |
| `js/mapas/` | Um arquivo por mapa: lugares, cartas, falas e festas. Para criar outro, copie um, troque os textos, desenhe a cena em `js/tela/scenes.js` e ponha o arquivo no `index.html` |
| `js/tela/ads.js` | Propaganda entre partidas |
| `js/online/qr.js` | QR code do convite, desenhado aqui mesmo, sem outro site |
| `js/tela/light.js` | Modo leve para TV e aparelho fraco: menos redesenho e sem animação |
| `js/tela/tv.js` | Letras grandes para TV e a tela que não apaga (`midia/tela-acesa.mp4` é usado quando o navegador não tem esse pedido) |
| `js/base/old-browsers.js` | O que falta nos navegadores das TVs de 2022 a 2024 |
| `postar/` | Guia e montagem do site |
| `como-jogar.html`, `privacidade.html` | Páginas de texto do site |
| `firebase/`, `firebase.json` | Regras do banco e guia do online pelo Firebase |
| `servidor/` | Entrega o jogo e conecta os aparelhos pelo seu PC |
| `manual/` | Manual do código em Word, com receitas para mudar o jogo |

## Testes

Precisa só do Node.js:

```
node --test testes/*.test.js
```

- `partidas` joga partidas inteiras com bots e confere as regras a cada passo.
- `regras` confere trocas, dinheiro, partida salva e o que chega pela rede.
- `mapas` confere se cada mapa está completo e com as próprias falas.
- `novidades` confere dinheiro igual para todos, aviso da vez, vitória relâmpago, peões, falas, gráfico e álbum.
- `online` joga partidas online inteiras, com gente caindo e o anfitrião saindo.
- `postagem` monta o site de teste e confere propaganda, privacidade e links.
- `hospedagem` liga o site montado como a hospedagem faz e confere páginas, propaganda e convite.
- `firebase` confere a sala do Firebase com um banco de mentira: quedas, volta e saída.
- `servidor` confere o que o servidor entrega e o que ele recusa.
- `temas` mede o contraste dos textos em cada tema.

Para medir o equilíbrio depois de mudar uma regra (500 partidas, 4 jogadores):

```
node testes/equilibrio.js 500 4
```
