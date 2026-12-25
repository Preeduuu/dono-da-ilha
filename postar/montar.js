// Monta a pasta "site": o jogo e o servidor das salas, prontos para a hospedagem.
//   1. Preencha postar/config.json
//   2. Windows: dois cliques em postar/MONTAR.bat. Outros: node postar/montar.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const PAGES = ['index.html', 'como-jogar.html', 'privacidade.html'];
const ASSETS = ['icone.svg', 'capa.jpg', 'midia'];
/** Diz à hospedagem como ligar o servidor. */
const PACKAGE = {
  name: 'dono-da-ilha',
  private: true,
  scripts: { start: 'node servidor/server.js --site' },
  engines: { node: '>=20' },
};

/** Confere o que a pessoa preencheu. Devolve a lista de problemas. */
function checkConfig({ dominio, email, adsense }) {
  const problems = [];
  if (!/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[a-z0-9._-]+)?$/i.test(dominio || ''))
    problems.push('dominio: escreva só o endereço, como "donodailha.com.br" (sem https:// e sem barra).');
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email || ''))
    problems.push('email: escreva o e-mail de contato que vai aparecer na página de privacidade.');
  if (adsense && !/^ca-pub-\d{16}$/.test(adsense))
    problems.push('adsense: o código tem o formato "ca-pub-" e 16 números. Deixe vazio se ainda não tem.');
  return problems;
}

/** Trechos <!-- nome ... /nome --> nascem escondidos: mostra ou tira de vez. */
const hiddenPart = (html, name, show) =>
  html.replace(new RegExp(`\\s*<!-- ${name}\\b([\\s\\S]*?)/${name} -->`, 'g'), show ? '$1' : '');
/** Trechos <!-- nome --> ... <!-- /nome --> nascem visíveis: mantém ou tira. */
const visiblePart = (html, name, keep) =>
  html.replace(new RegExp(`\\s*<!-- ${name} -->([\\s\\S]*?)<!-- /${name} -->`, 'g'), keep ? '$1' : '');

function buildPage(html, page, { dominio, email, adsense }) {
  const url = `https://${dominio}/${page === 'index.html' ? '' : page}`;
  const title = /<title>([^<]*)/.exec(html)[1];
  const about = /<meta name="description" content="([^"]*)"/.exec(html)[1];
  const head = [
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:locale" content="pt_BR">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${about}">`,
    `<meta property="og:image" content="https://${dominio}/capa.jpg">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ];
  if (adsense) {
    if (page === 'index.html') head.push('<meta name="anuncios" content="adsense">');
    head.push(
      `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsense}" crossorigin="anonymous"></script>`,
    );
    // Os anúncios vêm de muitos endereços do Google: a trava de segurança do jogo sozinho bloquearia todos.
    html = html.replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
  }
  html = html.replace(/\s*<meta name="claude:search"[^>]*>/, '');
  html = hiddenPart(html, 'com-anuncios', !!adsense);
  html = hiddenPart(html, 'contato', !!email);
  html = visiblePart(html, 'sem-anuncios', !adsense);
  return html.replaceAll('{{EMAIL}}', email).replace('</head>', () => `  ${head.join('\n  ')}\n</head>`);
}

/**
 * Junta os arquivos num só: no celular, cada arquivo é uma viagem até a hospedagem.
 * O js/main.js fica separado porque o servidor liga as salas logo antes dele.
 * O ?v= muda junto com o conteúdo, para ninguém ficar com metade da versão antiga.
 */
function bundle(html, out) {
  const join = (tag, file, separator) => {
    const found = [...html.matchAll(tag)];
    const content = found.map(([, src]) => fs.readFileSync(path.join(ROOT, src), 'utf8')).join(separator);
    fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
    fs.writeFileSync(path.join(out, file), content);
    const version = crypto.createHash('sha256').update(content).digest('hex').slice(0, 8);
    found.slice(1).forEach(([whole]) => (html = html.replace(whole, '')));
    html = html.replace(found[0][0], () => found[0][0].replace(found[0][1], `${file}?v=${version}`));
  };
  join(/ *<link rel="stylesheet" href="(css\/[^"]+)">\n/g, 'css/jogo.css', '\n');
  join(/ *<script src="(js\/(?!main\.js)[^"]+)"><\/script>\n/g, 'js/jogo.js', '\n;\n');
  fs.cpSync(path.join(ROOT, 'js/main.js'), path.join(out, 'js/main.js'));
  return html;
}

function build(config, out) {
  fs.mkdirSync(out, { recursive: true });
  // Recomeça do zero, mas não apaga o histórico de quem usa Git nesta pasta.
  for (const old of fs.readdirSync(out))
    if (old !== '.git') fs.rmSync(path.join(out, old), { recursive: true, force: true });
  for (const page of PAGES) {
    let html = fs.readFileSync(path.join(ROOT, page), 'utf8').replace(/\r\n/g, '\n');
    if (page === 'index.html') html = bundle(html, out);
    fs.writeFileSync(path.join(out, page), buildPage(html, page, config));
  }
  // As páginas de regras e privacidade usam os estilos separados.
  for (const item of ['css', ...ASSETS]) fs.cpSync(path.join(ROOT, item), path.join(out, item), { recursive: true });
  for (const file of ['server.js', 'sala.js'])
    fs.cpSync(path.join(ROOT, 'servidor', file), path.join(out, 'servidor', file));
  fs.writeFileSync(path.join(out, 'package.json'), JSON.stringify(PACKAGE, null, 2) + '\n');
  const urls = PAGES.map((p) => `<url><loc>https://${config.dominio}/${p === 'index.html' ? '' : p}</loc></url>`);
  fs.writeFileSync(
    path.join(out, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`,
  );
  fs.writeFileSync(
    path.join(out, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: https://${config.dominio}/sitemap.xml\n`,
  );
  if (config.adsense)
    fs.writeFileSync(path.join(out, 'ads.txt'), `google.com, ${config.adsense.slice(3)}, DIRECT, f08c47fec0942fa0\n`);
}

if (require.main === module) {
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8').replace(/^\uFEFF/, ''));
  const problems = checkConfig(config);
  if (problems.length) {
    console.log('\nFalta arrumar em postar/config.json:\n  - ' + problems.join('\n  - ') + '\n');
    process.exitCode = 1;
  } else {
    build(config, path.join(ROOT, 'site'));
    console.log(`\nPronto! Envie tudo o que está na pasta "site" para a hospedagem de ${config.dominio}.`);
    console.log(config.adsense ? 'Propaganda: ligada.\n' : 'Propaganda: desligada (sem código do AdSense).\n');
  }
}
module.exports = { build, bundle, checkConfig };
