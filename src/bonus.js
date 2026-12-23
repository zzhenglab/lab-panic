function chart(peaks, color) {
  const path = peaks
    .map(
      ([x, y]) =>
        "L" + (x - 5) + " 68 L" + x + " " + y + " L" + (x + 5) + " 68",
    )
    .join(" ");
  return (
    '<svg viewBox="0 0 160 80" aria-hidden="true"><path d="M6 6V68H156" stroke="#7094a6" stroke-width="1.5" fill="none"/><path d="M6 68 ' +
    path +
    ' L156 68" stroke="' +
    color +
    '" stroke-width="3" stroke-linejoin="round" fill="none"/></svg>'
  );
}
function rotor(n, m) {
  let s =
    '<svg viewBox="0 0 160 90" aria-hidden="true"><circle cx="80" cy="45" r="43" fill="#47647d"/><circle cx="80" cy="45" r="13" fill="#0b253e"/>';
  for (let i = 0; i < 8; i++) {
    let a = (i * Math.PI) / 4;
    s +=
      '<circle cx="' +
      (80 + 30 * Math.cos(a)) +
      '" cy="' +
      (45 + 30 * Math.sin(a)) +
      '" r="8" stroke="#bbbbcc" fill="' +
      (i === n || i === m ? "#ffd449" : "#0b253e") +
      '"/>';
  }
  return s + "</svg>";
}
export function bonus(tr, spin) {
  const n = Math.floor(Math.random() * 4);
  const correct = Math.random() < 0.5 ? 0 : 1;
  const match = [
    [29 + n * 4, 15],
    [65 + n * 3, 40],
    [107 - n * 3, 26],
    [138, 50],
  ];
  const other = match.map(([x, y], i) => [
    x + (i === 1 ? -13 : i === 2 ? 16 : 0),
    y,
  ]);
  const images = spin
    ? [rotor(n, n + 4), rotor(n, n + 3)]
    : [chart(match, "#51efdb"), chart(other, "#51efdb")];
  if (correct) images.reverse();
  const title = spin
    ? tr("Balance the rotor", "离心机配平")
    : tr("Match the peaks", "寻找相同的衍射峰");
  const hint = spin
    ? tr(
        "Two equal tubes. Which pair sits directly opposite?",
        "两管等重的样品，哪组正好相对？",
      )
    : tr(
        "Which pattern has peaks in the same positions?",
        "哪张图的峰位与样品一致？",
      );
  const prompt =
    "<small>" +
    tr("BONUS  +75   ·   CLOCK PAUSED", "额外挑战 +75　·　计时暂停") +
    "</small><h1>" +
    title +
    "</h1><p>" +
    hint +
    "</p>" +
    (spin ? "" : '<div class="trace">' + chart(match, "#087986") + "</div>") +
    '<div class="choices bonus">' +
    images
      .map(
        (image, i) =>
          '<button data-answer="' +
          i +
          '">' +
          image +
          (i ? "B" : "A") +
          "</button>",
      )
      .join("") +
    "</div>";
  return { correct, prompt };
}
