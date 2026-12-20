function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function appendHighlightedText(element, text, targetWords) {
  element.textContent = "";
  const words = [...new Set(targetWords.filter(Boolean))]
    .sort((a, b) => b.length - a.length);

  if (words.length === 0) {
    element.textContent = text;
    return;
  }

  const pattern = new RegExp(
    `(^|[^\\p{L}\\p{N}])(${words.map(escapeRegExp).join("|")})(?=$|[^\\p{L}\\p{N}])`,
    "giu"
  );

  let lastIndex = 0;
  for (const match of text.matchAll(pattern)) {
    const fullMatch = match[0];
    const leadingBoundary = match[1] || "";
    const target = match[2];
    const start = match.index;

    if (start > lastIndex) {
      element.appendChild(document.createTextNode(text.slice(lastIndex, start)));
    }

    if (leadingBoundary) {
      element.appendChild(document.createTextNode(leadingBoundary));
    }

    const underline = document.createElement("span");
    underline.className = "target-word";
    underline.textContent = target;
    element.appendChild(underline);

    lastIndex = start + fullMatch.length;
  }

  if (lastIndex < text.length) {
    element.appendChild(document.createTextNode(text.slice(lastIndex)));
  }
}

async function loadVocabulary() {
  const list = document.getElementById("sentence-list");
  const count = document.getElementById("word-count");
  const toggle = document.getElementById("translation-toggle");
  let translationsVisible = false;

  function updateTranslationVisibility() {
    document.querySelectorAll(".chinese, .translation-block").forEach((element) => {
      element.hidden = !translationsVisible;
    });

    toggle.textContent = translationsVisible
      ? "隐藏全部中文翻译"
      : "显示全部中文翻译";
    toggle.setAttribute("aria-pressed", String(translationsVisible));
  }

  toggle.addEventListener("click", () => {
    translationsVisible = !translationsVisible;
    updateTranslationVisibility();
  });

  try {
    const response = await fetch("./morals_and_virtues_vocabulary_article.json");
    if (!response.ok) throw new Error("Could not load the JSON file.");

    const data = await response.json();
    const targetWords = data.vocabulary.flatMap((item) => {
      // The abbreviation entry includes both "mm" and "millimetre".
      if (/^mm\b/i.test(item.word)) return ["mm", "millimetre"];
      return [item.word.trim()];
    });

    list.innerHTML = "";
    data.vocabulary.forEach((item, index) => {
      const card = document.createElement("article");
      card.className = "sentence-card";

      const number = document.createElement("p");
      number.className = "sentence-number";
      number.textContent = `${index + 1}. ${item.word}`;

      const english = document.createElement("p");
      english.className = "english";
      appendHighlightedText(english, item.sentence, targetWords);

      const chinese = document.createElement("p");
      chinese.className = "chinese";
      chinese.textContent = item.sentence_translation;
      chinese.hidden = true;

      card.append(number, english, chinese);
      list.appendChild(card);
    });

    count.textContent = `${data.vocabulary.length} sentences`;

    document.getElementById("article-heading").textContent = data.article.title;
    appendHighlightedText(
      document.getElementById("article-text"),
      data.article.text,
      targetWords
    );
    document.getElementById("article-translation").textContent =
      data.article.translation;

    updateTranslationVisibility();
  } catch (error) {
    list.innerHTML = "";
    const message = document.createElement("p");
    message.className = "error";
    message.textContent =
      "The vocabulary data could not be loaded. Make sure the JSON file is in the same folder and open the website through a local web server.";
    list.appendChild(message);
    console.error(error);
  }
}

loadVocabulary();
