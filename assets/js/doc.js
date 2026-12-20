"use strict";
document.querySelectorAll("[data-mail]").forEach(el => { const m = el.dataset.mail.split("|").reverse().join("@"); el.href = "mailto:" + m; el.textContent = m; });
