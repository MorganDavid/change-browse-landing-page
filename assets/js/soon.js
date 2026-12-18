// Downloads and the GitHub repository aren't public yet: their links say so instead.
document.addEventListener("click", function (event) {
  var link = event.target.closest && event.target.closest("[data-soon]");
  if (!link) return;
  event.preventDefault();
  alert("Coming soon");
});
