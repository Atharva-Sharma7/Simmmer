/* Board and voice-note wording. Hindi and Gujarati need a native reader's check. */
window.SIMMMER_WORDS = {
  en: { tag: 'en-IN', day: 'Today', date: 'en-IN', lv: ['Normal', 'Caution', 'High heat'], and: ' and ', when: (a, b) => `${a} to ${b}`,
    part: h => h < 12 ? 'morning' : h < 16 ? 'afternoon' : h < 20 ? 'evening' : 'night',
    rest: n => n ? [`${n} minutes`, 'rest every hour'] : ['Shade', 'rest when you need to'], water: ['Water', 'drink often'],
    say: (s, n, lv, w) => lv === 0 ? `Today the heat at ${s} is normal. Drink water often.` : `Today at ${s}: ${lv === 2 ? 'high heat' : 'be careful of the heat'} ${w}. ${n ? `Rest ${n} minutes every hour. ` : ''}Drink water often. If you feel dizzy, stop and tell someone.` },
  hi: { tag: 'hi-IN', day: 'आज', date: 'hi-IN', lv: ['ठीक', 'सावधान', 'तेज़ गर्मी'], and: ' और ', when: (a, b) => `${a} बजे से ${b} बजे तक`,
    part: h => h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात',
    rest: n => n ? [`${n} मिनट`, 'हर घंटे आराम'] : ['छाया', 'ज़रूरत हो तो आराम'], water: ['पानी', 'बार-बार पिएँ'],
    say: (s, n, lv, w) => lv === 0 ? 'आज काम की जगह पर गर्मी सामान्य रहेगी। बार-बार पानी पिएँ।' : `आज ${w} ${lv === 2 ? 'तेज़ गर्मी रहेगी' : 'गर्मी से सावधान रहें'}। ${n ? `हर घंटे ${n} मिनट आराम करें। ` : ''}बार-बार पानी पिएँ। चक्कर आए तो काम रोकें और किसी को बताएँ।` },
  gu: { tag: 'gu-IN', day: 'આજે', date: 'gu-IN', lv: ['સામાન્ય', 'સાવધાન', 'વધુ ગરમી'], and: ' અને ', when: (a, b) => `${a} વાગ્યાથી ${b} વાગ્યા સુધી`,
    part: h => h < 12 ? 'સવારે' : h < 16 ? 'બપોરે' : h < 20 ? 'સાંજે' : 'રાત્રે',
    rest: n => n ? [`${n} મિનિટ`, 'દર કલાકે આરામ'] : ['છાંયો', 'જરૂર પડે ત્યારે આરામ'], water: ['પાણી', 'વારંવાર પીઓ'],
    say: (s, n, lv, w) => lv === 0 ? 'આજે કામની જગ્યાએ ગરમી સામાન્ય રહેશે. વારંવાર પાણી પીઓ.' : `આજે ${w} ${lv === 2 ? 'વધુ ગરમી રહેશે' : 'ગરમીથી સાવધાન રહો'}. ${n ? `દર કલાકે ${n} મિનિટ આરામ કરો. ` : ''}વારંવાર પાણી પીઓ. ચક્કર આવે તો કામ રોકો અને કોઈને કહો.` }
};
