/* Plantillas de interfaz reutilizables. Reciben datos y devuelven HTML. */
window.BirthdayTemplates = (function () {
  "use strict";

  function icon(name, extraClass) {
    return '<svg class="icon' + (extraClass ? " " + extraClass : "") + '" aria-hidden="true"><use href="#icon-' + name + '"></use></svg>';
  }

  function renderLetter(letter) {
    var paragraphs = letter.paragraphs.map(function (text, index) {
      var className = index === 0 ? ' class="letter-paper__dropcap"' : "";
      return "<p" + className + ">" + text + "</p>";
    }).join("");

    return (
      '<p class="letter-paper__salute">' + letter.salutation + "</p>" +
      paragraphs +
      '<div class="letter-paper__sign"><span>' + letter.closing + "</span><strong>" + letter.signature + "</strong></div>" +
      '<p class="letter-paper__ps"><strong>P.D.</strong> ' + letter.ps + "</p>"
    );
  }

  function renderReasons(items) {
    return items.map(function (item, index) {
      var number = String(index + 1).padStart(2, "0");
      return (
        '<article class="reason-card tone-' + item.tone + '" data-reveal style="--delay: ' + (index * 90) + 'ms">' +
          '<div class="reason-card__top">' +
            '<span class="reason-card__icon" aria-hidden="true">' + icon(item.icon) + "</span>" +
            '<span class="reason-card__index" aria-hidden="true">' + number + "</span>" +
          "</div>" +
          '<h3 class="reason-card__title">' + item.title + "</h3>" +
          '<p class="reason-card__text">' + item.text + "</p>" +
          '<span class="reason-card__tag">' + item.tag + "</span>" +
        "</article>"
      );
    }).join("");
  }

  return {
    icon: icon,
    renderLetter: renderLetter,
    renderReasons: renderReasons
  };
})();
