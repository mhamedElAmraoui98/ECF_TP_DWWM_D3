/* Tests unitaires du devoir 3 - Le Fil Sobre
   Lancer : npm install jsdom   puis   node --test tests/
   (jsdom ne sert qu'aux tests, il n'est pas envoyé aux visiteurs du site) */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const RACINE = path.join(__dirname, '..');
const script = require(path.join(RACINE, 'script.js'));

// Charge une vraie page du site dans un faux navigateur
function charger(fichier) {
  const html = fs.readFileSync(path.join(RACINE, fichier), 'utf8').replace(/<script[^>]*><\/script>/, '');
  const dom = new JSDOM(html);
  global.document = dom.window.document;
  return dom.window.document;
}
function saisir(doc, valeur) {
  const form = doc.querySelector('[data-bienvenue]');
  form.querySelector('input').value = valeur;
  form.dispatchEvent(new doc.defaultView.Event('submit', { cancelable: true }));
  return form;
}
const visibles = (doc) => [...doc.querySelectorAll('li[data-categorie]')].filter((li) => !li.hidden);

/* ---------- Fonctionnalité 1 : prénom et message de bienvenue ---------- */
test('F1 - un prénom simple est accepté', () => {
  assert.deepEqual(script.validerPrenom('Mohamed'), { ok: true, prenom: 'Mohamed' });
});
test('F1 - accents, tiret, apostrophe et prénom composé sont acceptés', () => {
  for (const p of ['Zoé', 'Jean-Pierre', 'D’Artagnan', "O'Neil", 'Anne Marie', 'Éloïse']) {
    assert.equal(script.validerPrenom(p).ok, true, p);
  }
});
test('F1 - les espaces autour du prénom sont retirés', () => {
  assert.equal(script.validerPrenom('   Léa  ').prenom, 'Léa');
});
test('F1 - un champ vide ou fait d’espaces est refusé', () => {
  for (const v of ['', '   ', null, undefined]) {
    assert.equal(script.validerPrenom(v).ok, false);
  }
});
test('F1 - 30 caractères acceptés, 31 refusés', () => {
  assert.equal(script.validerPrenom('a'.repeat(30)).ok, true);
  assert.equal(script.validerPrenom('a'.repeat(31)).ok, false);
});
test('F1 - chiffres, symboles et émojis sont refusés', () => {
  for (const v of ['Léa2', '12345', 'Léa!', 'a@b', '😀', '-Léa', 'Léa-']) {
    assert.equal(script.validerPrenom(v).ok, false, v);
  }
});
test('F1 - le message de bienvenue contient le prénom', () => {
  assert.equal(script.messageBienvenue('Léa'), 'Bienvenue sur Le Fil Sobre, Léa !');
});
test('F1 - sur la page d’accueil, le clic sur Valider affiche le message', () => {
  const doc = charger('index.html');
  script.initBienvenue(doc);
  const form = saisir(doc, 'Léa');
  assert.equal(form.hidden, false);
  assert.equal(form.querySelector('[data-sortie]').textContent, 'Bienvenue sur Le Fil Sobre, Léa !');
});
test('F1 - une saisie vide affiche une erreur et marque le champ invalide', () => {
  const doc = charger('index.html');
  script.initBienvenue(doc);
  const form = saisir(doc, '');
  assert.match(form.querySelector('[data-sortie]').textContent, /prénom/);
  assert.equal(form.querySelector('input').getAttribute('aria-invalid'), 'true');
});
test('F1 - après une erreur, une saisie correcte retire l’état invalide', () => {
  const doc = charger('index.html');
  script.initBienvenue(doc);
  saisir(doc, '');
  const form = saisir(doc, 'Sara');
  assert.equal(form.querySelector('input').hasAttribute('aria-invalid'), false);
});

/* ---------- Fonctionnalité 2 : masquer / afficher un article ---------- */
test('F2 - chaque article reçoit un bouton Masquer', () => {
  const doc = charger('articles.html');
  script.initArticles(doc, '');
  assert.equal(doc.querySelectorAll('button.bascule').length, 8);
});
test('F2 - un clic masque le contenu, un second clic le réaffiche', () => {
  const doc = charger('articles.html');
  script.initArticles(doc, '');
  const bouton = doc.querySelector('button.bascule');
  const corps = doc.getElementById(bouton.getAttribute('aria-controls'));
  bouton.click();
  assert.equal(corps.hidden, true);
  assert.equal(bouton.getAttribute('aria-expanded'), 'false');
  assert.equal(bouton.textContent, 'Afficher l’article');
  bouton.click();
  assert.equal(corps.hidden, false);
  assert.equal(bouton.getAttribute('aria-expanded'), 'true');
  assert.equal(bouton.textContent, 'Masquer l’article');
});
test('F2 - masquer un article ne touche pas aux autres', () => {
  const doc = charger('articles.html');
  script.initArticles(doc, '');
  doc.querySelectorAll('button.bascule')[0].click();
  const caches = doc.querySelectorAll('[data-corps][hidden]');
  assert.equal(caches.length, 1);
});

/* ---------- Fonctionnalité 3 : filtre par catégorie ---------- */
function filtrer(doc, valeur) {
  const choix = doc.querySelector('[data-filtre] select');
  choix.value = valeur;
  choix.dispatchEvent(new doc.defaultView.Event('change'));
}
test('F3 - au départ, les 8 articles sont affichés', () => {
  const doc = charger('articles.html');
  script.initArticles(doc, '');
  assert.equal(visibles(doc).length, 8);
  assert.equal(doc.querySelector('[data-etat]').textContent, '8 articles affichés');
});
test('F3 - chaque catégorie n’affiche que ses articles', () => {
  const attendu = { 'Éco-conception': 4, 'Accessibilité': 2, 'Matériel': 1, 'Usages': 1 };
  for (const [categorie, nombre] of Object.entries(attendu)) {
    const doc = charger('articles.html');
    script.initArticles(doc, '');
    filtrer(doc, categorie);
    const v = visibles(doc);
    assert.equal(v.length, nombre, categorie);
    assert.ok(v.every((li) => li.dataset.categorie === categorie), categorie);
  }
});
test('F3 - le message annonce le bon nombre (singulier et pluriel)', () => {
  const doc = charger('articles.html');
  script.initArticles(doc, '');
  filtrer(doc, 'Matériel');
  assert.equal(doc.querySelector('[data-etat]').textContent, '1 article affiché');
  filtrer(doc, 'Accessibilité');
  assert.equal(doc.querySelector('[data-etat]').textContent, '2 articles affichés');
});
test('F3 - "Toutes les catégories" réaffiche tout', () => {
  const doc = charger('articles.html');
  script.initArticles(doc, '');
  filtrer(doc, 'Usages');
  filtrer(doc, '');
  assert.equal(visibles(doc).length, 8);
});
test('F3 - le filtre ne défait pas un article déjà masqué', () => {
  const doc = charger('articles.html');
  script.initArticles(doc, '');
  doc.querySelectorAll('button.bascule')[0].click();
  filtrer(doc, 'Usages');
  filtrer(doc, '');
  assert.equal(doc.querySelectorAll('[data-corps][hidden]').length, 1);
});
test('F3 - le lien ?categorie=Usages présélectionne le filtre', () => {
  const doc = charger('articles.html');
  script.initArticles(doc, '?categorie=Usages');
  assert.equal(doc.querySelector('[data-filtre] select').value, 'Usages');
  assert.equal(visibles(doc).length, 1);
});
test('F3 - les liens de l’accueil pointent vers une catégorie existante', () => {
  const doc = charger('index.html');
  const noms = ['Éco-conception', 'Accessibilité', 'Matériel', 'Usages'];
  const liens = [...doc.querySelectorAll('a.plus')].map((a) => decodeURIComponent(a.getAttribute('href').split('=')[1]));
  assert.deepEqual(liens.sort(), noms.sort());
});

/* ---------- Sécurité ---------- */
const attaques = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'; DROP TABLE articles; --",
  'javascript:alert(1)',
  '{{7*7}}',
  '&lt;b&gt;',
];
test('S1 - les saisies dangereuses sont refusées par la validation', () => {
  for (const a of attaques) {
    assert.equal(script.validerPrenom(a).ok, false, a);
  }
});
test('S2 - une injection saisie dans le champ ne crée aucune balise dans la page', () => {
  for (const a of attaques) {
    const doc = charger('index.html');
    const avant = doc.querySelectorAll('*').length;
    script.initBienvenue(doc);
    const form = saisir(doc, a);
    assert.equal(doc.querySelectorAll('*').length, avant, a);
    assert.equal(form.querySelector('[data-sortie]').children.length, 0, a);
    assert.equal(doc.querySelectorAll('script, img[onerror], svg[onload]').length, 0, a);
  }
});
test('S3 - le texte affiché ne contient jamais la saisie dangereuse', () => {
  const doc = charger('index.html');
  script.initBienvenue(doc);
  const form = saisir(doc, '<img src=x onerror=alert(1)>');
  assert.equal(form.querySelector('[data-sortie]').textContent.includes('<'), false);
});
test('S4 - un paramètre d’URL inconnu ou piégé est ignoré (liste blanche)', () => {
  for (const q of ['?categorie=<script>alert(1)</script>', '?categorie=constructor', '?categorie=__proto__', '?categorie=Inconnue']) {
    const doc = charger('articles.html');
    script.initArticles(doc, q);
    assert.equal(doc.querySelector('[data-filtre] select').value, '', q);
    assert.equal(visibles(doc).length, 8, q);
  }
});
test('S5 - le code n’utilise aucune fonction à risque', () => {
  const code = fs.readFileSync(path.join(RACINE, 'script.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const interdit of ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'eval(', 'new Function', 'setTimeout("', 'localStorage', 'fetch(', 'XMLHttpRequest']) {
    assert.equal(code.includes(interdit), false, interdit);
  }
});
test('S6 - le script est local et sans bibliothèque externe', () => {
  for (const f of ['index.html', 'articles.html', 'article.html', 'a-propos.html']) {
    const html = fs.readFileSync(path.join(RACINE, f), 'utf8');
    const srcs = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(srcs, ['script.js'], f);
    assert.equal(/<script[^>]*>[^<]+<\/script>/.test(html), false, f + ' : pas de script en ligne');
  }
});
test('S7 - la taille du script reste petite (éco-conception)', () => {
  assert.ok(fs.statSync(path.join(RACINE, 'script.js')).size < 8 * 1024);
});
