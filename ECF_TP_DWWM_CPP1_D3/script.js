
(function (global) {
  'use strict';

  var LONGUEUR_MAX = 30;
  var MOTIF_PRENOM = /^\p{L}+(?:[ '’-]\p{L}+)*$/u;


  function validerPrenom(saisie) {
    var prenom = String(saisie == null ? '' : saisie).normalize('NFC').trim();
    if (prenom === '') {
      return { ok: false, erreur: 'Veuillez saisir votre prénom.' };
    }
    if (prenom.length > LONGUEUR_MAX) {
      return { ok: false, erreur: 'Votre prénom ne doit pas dépasser ' + LONGUEUR_MAX + ' caractères.' };
    }
    if (!MOTIF_PRENOM.test(prenom)) {
      return { ok: false, erreur: 'Utilisez uniquement des lettres, des espaces, des tirets ou des apostrophes.' };
    }
    return { ok: true, prenom: prenom };
  }

  function messageBienvenue(prenom) {
    return 'Bienvenue sur Le Fil Sobre, ' + prenom + ' !';
  }

  function categorieValide(valeur, autorisees) {
    return autorisees.indexOf(valeur) !== -1 ? valeur : '';
  }

  function initBienvenue(racine) {
    var formulaire = racine.querySelector('[data-bienvenue]');
    if (!formulaire) { return; }
    var champ = formulaire.querySelector('input');
    var sortie = formulaire.querySelector('[data-sortie]');

    formulaire.hidden = false;
    formulaire.addEventListener('submit', function (evenement) {
      evenement.preventDefault();
      var resultat = validerPrenom(champ.value);
      if (resultat.ok) {
        champ.removeAttribute('aria-invalid');
        sortie.textContent = messageBienvenue(resultat.prenom); // textContent : jamais de HTML
      } else {
        champ.setAttribute('aria-invalid', 'true');
        sortie.textContent = resultat.erreur;
      }
    });
  }

  function initArticles(racine, recherche) {
    var liste = racine.querySelector('[data-liste-articles]');
    if (!liste) { return; }
    var articles = liste.querySelectorAll('li[data-categorie]');

    Array.prototype.forEach.call(articles, function (article) {
      var corps = article.querySelector('[data-corps]');
      var titre = article.querySelector('h2');
      if (!corps || !titre) { return; }
      var bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'bascule';
      bouton.setAttribute('aria-controls', corps.id);
      bouton.setAttribute('aria-expanded', 'true');
      bouton.textContent = 'Masquer l’article';
      bouton.addEventListener('click', function () {
        var masque = !corps.hidden;
        corps.hidden = masque;
        bouton.setAttribute('aria-expanded', String(!masque));
        bouton.textContent = masque ? 'Afficher l’article' : 'Masquer l’article';
      });
      titre.insertAdjacentElement('afterend', bouton);
    });

    var formulaire = racine.querySelector('[data-filtre]');
    if (!formulaire) { return; }
    var choix = formulaire.querySelector('select');
    var etat = formulaire.querySelector('[data-etat]');
    var autorisees = Array.prototype.map.call(choix.options, function (o) { return o.value; });

    function appliquer(categorie) {
      var visibles = 0;
      Array.prototype.forEach.call(articles, function (article) {
        var afficher = categorie === '' || article.getAttribute('data-categorie') === categorie;
        article.hidden = !afficher;
        if (afficher) { visibles += 1; }
      });
      etat.textContent = visibles + (visibles > 1 ? ' articles affichés' : ' article affiché');
    }

    formulaire.hidden = false;
    choix.addEventListener('change', function () {
      appliquer(categorieValide(choix.value, autorisees));
    });

    var depart = categorieValide(new URLSearchParams(recherche || '').get('categorie') || '', autorisees);
    choix.value = depart;
    appliquer(depart);
  }

  function initTout() {
    initBienvenue(document);
    initArticles(document, global.location ? global.location.search : '');
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      validerPrenom: validerPrenom, messageBienvenue: messageBienvenue,
      categorieValide: categorieValide, initBienvenue: initBienvenue, initArticles: initArticles
    };
  } else {
    global.FilSobre = {
      validerPrenom: validerPrenom, messageBienvenue: messageBienvenue,
      categorieValide: categorieValide, initBienvenue: initBienvenue, initArticles: initArticles
    };
    initTout();
  }
})(typeof window !== 'undefined' ? window : globalThis);
