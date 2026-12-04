// Answers well-defined questions directly from computed data (exact numbers, no AI guesswork).
// Anything open-ended (e.g. "how can I reduce my expenses?") goes to the AI with the figures as context.

const detectIntent = (msg) => {
  const m = msg.toLowerCase();
  if (/compar|vs\.?|versus|last month|previous month|than last/.test(m)) return 'compare';
  if (/reduce|cut|lower|cheaper|economi|tips?|advice|improve|save more|recommend/.test(m)) return 'reduce';
  if (/predict|forecast|project|estimate|end of (the )?month|will i spend/.test(m)) return 'predict';
  if (/highest|biggest|largest|top|most|maximum/.test(m) && /categor|spend|expens|money/.test(m)) return 'highest';
  if (/sav(e|ed|ing|ings)/.test(m)) return 'saved';
  if (/budget|limit|remaining|left/.test(m)) return 'budget';
  if (/income|earn|salary|made/.test(m)) return 'income';
  if (/spen[dt]|expens|cost|paid/.test(m)) return 'spend';
  return 'general';
};

function answerFromData(intent, s, fmt) {
  const label = s.monthName;
  switch (intent) {
    case 'spend':
      return s.expense === 0
        ? `You haven't recorded any expenses for ${label} yet.`
        : `In ${label} you've spent ${fmt(s.expense)} across ${s.expenseCount} transaction${s.expenseCount === 1 ? '' : 's'}.`;
    case 'highest':
      return s.topCategory
        ? `Your highest expense category in ${label} is ${s.topCategory.category} at ${fmt(s.topCategory.total)}, ${s.topCategory.percent}% of your spending.`
        : `There are no expenses for ${label} yet, so there is no top category.`;
    case 'saved':
      if (s.income === 0) return `No income is recorded for ${label}, so savings can't be calculated. Your expenses were ${fmt(s.expense)}.`;
      return s.savings >= 0
        ? `You saved ${fmt(s.savings)} in ${label}, which is ${s.savingsRate}% of your ${fmt(s.income)} income.`
        : `You spent ${fmt(-s.savings)} more than you earned in ${label} (income ${fmt(s.income)}, expenses ${fmt(s.expense)}).`;
    case 'income':
      return s.income === 0 ? `No income is recorded for ${label} yet.` : `Your income for ${label} is ${fmt(s.income)} across ${s.incomeCount} entr${s.incomeCount === 1 ? 'y' : 'ies'}.`;
    case 'compare': {
      if (s.prev.expense === 0 && s.expense === 0) return `There's no spending recorded for ${label} or ${s.prevMonthName} to compare.`;
      const diff = s.expense - s.prev.expense;
      const dir = diff > 0 ? 'more' : diff < 0 ? 'less' : 'the same';
      let reply = `${label}: ${fmt(s.expense)} vs ${s.prevMonthName}: ${fmt(s.prev.expense)}.`;
      if (diff !== 0) reply += ` You're spending ${fmt(Math.abs(diff))} ${dir}${s.expenseChangePercent !== null ? ` (${Math.abs(s.expenseChangePercent)}%)` : ''}.`;
      const prevMap = Object.fromEntries(s.prev.categories.map((c) => [c.category, c.total]));
      const moves = s.categories.map((c) => ({ category: c.category, delta: c.total - (prevMap[c.category] || 0) }));
      s.prev.categories.forEach((c) => { if (!s.categories.find((x) => x.category === c.category)) moves.push({ category: c.category, delta: -c.total }); });
      moves.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
      if (moves[0] && moves[0].delta !== 0) reply += ` The biggest change is ${moves[0].category} (${moves[0].delta > 0 ? '+' : '-'}${fmt(Math.abs(moves[0].delta))}).`;
      return reply;
    }
    case 'predict': {
      const p = s.prediction;
      if (p.projected === 0) return 'There is not enough transaction history yet to estimate your spending.';
      let reply = `Based on your spending so far${p.average3Months > 0 ? ' and your recent monthly average' : ''}, you're likely to spend about ${fmt(p.projected)} in ${s.monthName}.`;
      const overall = s.budgets.find((b) => b.category === 'Overall');
      if (overall) reply += p.projected > overall.limit ? ` That would exceed your ${fmt(overall.limit)} budget.` : ` That is within your ${fmt(overall.limit)} budget.`;
      return reply;
    }
    case 'budget':
      if (!s.budgets.length) return `You haven't set any budgets for ${s.monthName} yet. Open the Budgets page to create one.`;
      return `Budgets for ${s.monthName}: ` + s.budgets.map((b) => `${b.category} ${fmt(b.spent)} of ${fmt(b.limit)} (${b.percent}%)`).join('; ') + '.';
    default:
      return null;
  }
}

const HELP = "I can answer questions like \"How much did I spend this month?\", \"What is my highest expense category?\", \"How much did I save?\" or \"Compare this month with last month\". Try one of those!";

module.exports = { detectIntent, answerFromData, HELP };
