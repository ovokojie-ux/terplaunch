// The older pages moved into the new design (step 0.8). Old links and bookmarks (classic.html#/jobs and
// so on) land on the new page.
(function () {
  var h = location.hash.replace(/^#/, '');
  var m = h.match(/^\/job\/(.+)$/);
  var to = m ? '/launch/jobs/' + m[1]
    : ({ '/jobs': '/launch/jobs', '/tracker': '/launch/tracker', '/resume': '/plan/resume', '/events': '/plan/calendar', '/resources': '/plan/clubs' })[h.replace(/[?].*$/, '')] || '/';
  location.replace(to);
})();
