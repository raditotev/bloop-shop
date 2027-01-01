/* Forms: [Bulgarian plural, Bulgarian form after a number, gender, one in Bulgarian, English plural, one in English] */
const GOODS = {
  '🍎': ['ябълки', 'ябълки', 'f', 'ябълка', 'apples', 'apple'], '🍐': ['круши', 'круши', 'f', 'круша', 'pears', 'pear'],
  '🍌': ['банани', 'банана', 'm', 'банан', 'bananas', 'banana'], '🥕': ['моркови', 'моркова', 'm', 'морков', 'carrots', 'carrot'],
  '🍓': ['ягоди', 'ягоди', 'f', 'ягода', 'strawberries', 'strawberry'], '🐟': ['риби', 'риби', 'f', 'риба', 'fish', 'fish'],
  '🥚': ['яйца', 'яйца', 'n', 'яйце', 'eggs', 'egg'], '🧁': ['кексчета', 'кексчета', 'n', 'кексче', 'cupcakes', 'cupcake']
};
const LOT = 10;
const many = (e, n) => { const g = GOODS[e]; return K.num(n, g[2]) + ' ' + (n === 1 ? K.t(g[3], g[5]) : K.t(g[1], g[4])); };
const euro = n => K.num(n, 'n') + K.t(' евро', n === 1 ? ' euro' : ' euros');
const list = a => a.map((x, i) => (i && i === a.length - 1 ? K.t('и ', 'and ') : '') + x + (i === a.length - 1 ? '.' : ',')).join('|');

let served = K.store.get('bloop-shop', 0), order, price, shelf, basket, paid, paying, busy = false, slips, color = 0;
const sum = a => a.reduce((x, y) => x + y, 0);
const have = e => basket.filter(x => x === e).length;
const total = () => sum(Object.keys(order).map(e => order[e] * price[e]));

function newOrder() {
  const kinds = served < 3 ? 1 : served < 10 ? 2 : rnd(2, 3), top = served < 3 ? 5 : 4, dear = served < 6 ? 1 : served < 10 ? 2 : 3, limit = served < 10 ? 10 : 20;
  shelf = shuffle(Object.keys(GOODS)).slice(0, 6);
  do {
    price = {}; order = {};
    shelf.forEach(e => price[e] = rnd(1, dear));
    shuffle(shelf).slice(0, kinds).forEach(e => order[e] = rnd(served < 3 ? 2 : 1, top));
  } while (total() > limit);
  basket = []; paid = []; paying = false; slips = 0; color = served % K.COLORS.length;
}
const coins = () => served < 6 ? [1, 2] : served < 10 ? [1, 2, 5] : [1, 2, 5, 10];
const coin = (n, tag) => `<button class="coin c${n}" ${tag}="${n}" aria-label="${n} €">${n}</button>`;

function render() {
  const hide = served >= 3; // from here on the child does the sum
  K.stars(served % LOT, LOT);
  $('#who').innerHTML = `<div id="order">${Object.entries(order).map(([e, n]) => `<div class="want"><b>${n}</b><i>${e}</i></div>`).join('')}</div>${K.bloop(K.COLORS[color])}`;
  $('#shop').hidden = paying; $('#till').hidden = !paying;
  $('#shop').innerHTML = shelf.map(e => `<button class="item" data-e="${e}" aria-label="${K.t(GOODS[e][3], GOODS[e][5])}"><i>${e}</i><b>${price[e]} €</b></button>`).join('');
  const lines = Object.entries(order).map(([e, n]) => `<div><small>${e.repeat(n)}</small><b>${price[e] > 1 && n > 1 ? Array(n).fill(price[e]).join(' + ') + ' = ' : ''}${n * price[e]}</b></div>`).join('');
  const sumLine = Object.entries(order).map(([e, n]) => n * price[e]).join(' + ');
  $('#bill').innerHTML = lines + `<div class="sum"><span>${Object.keys(order).length > 1 ? sumLine + ' =' : ''}</span><b>${hide && slips < 2 ? '?' : total()} €</b></div>`;
  $('#coins').innerHTML = coins().map(n => coin(n, 'data-c')).join('');
  $('#tray').innerHTML = paying ? paid.map((n, i) => coin(n, `data-back="${i}" data-v`)).join('') : basket.map((e, i) => `<button class="chip" data-back="${i}" aria-label="${K.t('Върни', 'Put back')}"><i>${e}</i></button>`).join('');
  $('#count').textContent = paying ? sum(paid) + ' €' : basket.length;
  $('#ok').innerHTML = K.ICON.check; $('#ok').setAttribute('aria-label', K.t('Готово', 'Done'));
}
function ask() {
  if (busy) return;
  if (!paying) return K.say(K.t('Здравей! Искам ', 'Hello! I would like ') + list(Object.entries(order).map(([e, n]) => many(e, n))));
  if (served < 3) return K.say(K.t(`Струва ${euro(total())}. Сложѝ монетите.`, `That is ${euro(total())}. Put in the coins.`));
  return K.say(K.t('Колко струва всичко? Сметни и сложѝ парите.', 'How much is it all together? Add it up and put in the money.'));
}
function next() { newOrder(); render(); ask(); }

async function check() {
  if (busy) return;
  const wrong = async text => { slips++; K.sfx.no(); K.shake($('#who .bloop')); render(); K.say(text); };
  if (!paying) {
    const extra = basket.find(e => !order[e]);
    if (extra) return wrong(K.t(`Не искам ${GOODS[extra][0]}. Върни ги на рафта.`, `I don't want any ${GOODS[extra][4]}. Put them back.`));
    for (const e in order) if (have(e) !== order[e]) return wrong(!have(e) ? K.t(`Искам ${many(e, order[e])}.`, `I want ${many(e, order[e])}.`) : K.t(`Искам ${many(e, order[e])},|а в кошницата ${have(e) === 1 ? 'е' : 'са'} ${K.num(have(e), GOODS[e][2])}.`, `I want ${many(e, order[e])},|but the basket has ${K.num(have(e))}.`));
    paying = true; slips = 0; K.sfx.star(); render(); return ask();
  }
  const d = total() - sum(paid);
  if (d) return wrong(d > 0 ? K.t('Не стигат. Сложѝ още.', 'Not enough yet. Add some more.') + (slips ? '|' + K.t(`Трябват още ${euro(d)}.`, `You need ${euro(d)} more.`) : '') : K.t('Това е повече. Върни малко.', 'That is too much. Take some back.') + (slips ? '|' + K.t(`Върни ${euro(-d)}.`, `Take back ${euro(-d)}.`) : ''));
  busy = true; served++; K.store.set('bloop-shop', served);
  K.stars((served - 1) % LOT + 1, LOT); K.sfx.star(); K.burst($('#who')); $('#who .bloop').classList.add('glad');
  await K.say(K.t(`${euro(total())}. Точно! Благодаря!`, `${euro(total())}. Just right! Thank you!`).replace(/^./, c => c.toUpperCase()));
  if (served % LOT === 0) await K.party(K.t('Обслужи десет клиенти!', 'You served ten customers!'));
  busy = false; next();
}
$('#stage').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || busy) return;
  if (b.id === 'ok') return check();
  if (b.dataset.back) { (paying ? paid : basket).splice(+b.dataset.back, 1); K.sfx.back(); render(); return; }
  if (b.dataset.e && basket.length < 20) { const e = b.dataset.e; basket.push(e); K.sfx.tap(); render(); K.say(K.num(have(e), GOODS[e][2])); }
  if (b.dataset.c && sum(paid) + +b.dataset.c > 30) { K.sfx.no(); return K.shake($('#tray')); }
  if (b.dataset.c) { paid.push(+b.dataset.c); K.sfx.tap(); render(); K.say(K.num(sum(paid), 'n')); }
});
newOrder();
K.game({ name: ['Магазин Блуп', 'Bloop Shop'], about: ['Напълни кошницата и плати.', 'Fill the basket, then pay.'], start: () => { render(); ask(); }, render, ask });
