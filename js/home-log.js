(function () {
  var log = document.getElementById("job-log");
  if (!log) return;
  var sizers = log.querySelectorAll(".job-log-sizer");
  var line = log.querySelector(".job-log-line");
  if (!sizers.length || !line) return;
  var pick = Math.floor(Math.random() * sizers.length);
  line.innerHTML = sizers[pick].innerHTML;
})();
