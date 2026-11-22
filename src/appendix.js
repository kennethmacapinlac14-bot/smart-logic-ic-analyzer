const { p, appendix, figure, FIGDIR: F } = require("./lib");

function appA() {
  return [
    ...appendix("A", "GANTT CHART"),
    p("Figure A.1 shows the schedule of the study under the Waterfall-Agile hybrid development model described in Section 3.1. Weeks 1 and 2 hold the Waterfall phases; weeks 3 to 10 hold four two-week sprints, each closed by a review with the adviser."),
    ...figure(F + "fig_gantt.png", 6.5, "Gantt Chart of the Study"),
  ];
}
module.exports = { appA };
