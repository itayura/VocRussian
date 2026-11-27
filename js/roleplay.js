/* Guided Russian Roleplay Engine (online AI Edge Function + rich offline interactive fallback). */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.RoleplayEngine = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  const SCENARIOS = [
    {
      id: "cafe",
      level: "A1",
      icon: "☕",
      title: "Café in Moscow",
      partnerRole: "Friendly Barista",
      openingRu: "Здравствуйте! Что вы будете заказывать?",
      openingTranslit: "Zdravstvuyte! Chto vy budete zakazyvat'?",
      openingEn: "Hello! What would you like to order?",
      suggestions: ["Можно кофе с молоком, пожалуйста?", "Сколько это стоит?", "Спасибо, до свидания!"],
      turns: [
        {
          match: /кофе|чай|латте|американо|капучино|воду|вода/i,
          replyRu: "Отличный выбор! Вам большой или маленький? С сахаром?",
          replyTranslit: "Otlichnyy vybor! Vam bol'shoy ili malen'kiy? S sakharom?",
          replyEn: "Great choice! Would you like large or small? With sugar?",
          suggestions: ["Маленький, без сахара, пожалуйста.", "Большой, с молоком.", "Сколько с меня?"],
          tip: "Use «с» + Instrumental for extras: с молоком (with milk), с сахаром (with sugar), без сахара (Genitive: without sugar)."
        },
        {
          match: /больш|маленьк|сахар|молок|без/i,
          replyRu: "Записал! Что-нибудь ещё — круассан или сэндвич?",
          replyTranslit: "Zapisal! Chto-nibud' yeshchyo — kruassan ili sendvich?",
          replyEn: "Got it! Anything else — a croissant or a sandwich?",
          suggestions: ["Нет, спасибо. Сколько это стоит?", "Да, один круассан, пожалуйста."],
          tip: "«Нет, спасибо» is polite and natural when declining extras."
        },
        {
          match: /сколько|стоит|спасибо|пока|свидан|круассан|нет/i,
          replyRu: "С вас триста пятьдесят рублей. Приятного дня!",
          replyTranslit: "S vas trista pyat'desyat rubley. Priyatnogo dnya!",
          replyEn: "That's 350 rubles. Have a pleasant day!",
          suggestions: ["Спасибо! До свидания!", "Вот, пожалуйста."],
          tip: "«Приятного дня!» uses the Genitive case to wish someone a nice day."
        }
      ]
    },
    {
      id: "taxi",
      level: "A1",
      icon: "🚕",
      title: "Taking a Taxi",
      partnerRole: "Taxi Driver",
      openingRu: "Добрый день! Куда мы сегодня едем?",
      openingTranslit: "Dobryy den'! Kuda my segodnya yedem?",
      openingEn: "Good afternoon! Where are we going today?",
      suggestions: ["На вокзал, пожалуйста.", "В центр города.", "Сколько времени займёт дорога?"],
      turns: [
        {
          match: /вокзал|центр|аэропорт|метро|гостиниц|отель|улиц|адрес/i,
          replyRu: "Хорошо, поехали! Здесь сейчас немного пробки, но доедем минут за двадцать.",
          replyTranslit: "Khorosho, poyekhali! Zdes' seychas nemnogo probki, no doyedem minut za dvadtsat'.",
          replyEn: "Okay, let's go! There's a bit of traffic right now, but we'll arrive in about twenty minutes.",
          suggestions: ["Хорошо, спасибо.", "Можно открыть окно?", "Сколько времени займёт дорога?"],
          tip: "Notice «минут за двадцать» — placing «минут» before the number expresses 'approximately 20 minutes'."
        },
        {
          match: /окно|быстр|время|минут|долго|жарко|музык/i,
          replyRu: "Конечно, без проблем! Мы уже подъезжаем. Остановить здесь у входа?",
          replyTranslit: "Konechno, bez problem! My uzhe pod\"yezzhayem. Ostanovit' zdes' u vkhoda?",
          replyEn: "Sure, no problem! We're pulling up now. Should I stop here by the entrance?",
          suggestions: ["Да, здесь отлично. Спасибо!", "Чуть дальше, пожалуйста."],
          tip: "«У входа» uses у + Genitive ('by the entrance')."
        }
      ]
    },
    {
      id: "new_friend",
      level: "A1",
      icon: "👋",
      title: "Making a New Friend",
      partnerRole: "Katya from Saint Petersburg",
      openingRu: "Привет! Я Катя. А как тебя зовут? Откуда ты?",
      openingTranslit: "Privet! Ya Katya. A kak tebya zovut? Otkuda ty?",
      openingEn: "Hi! I'm Katya. What's your name? Where are you from?",
      suggestions: ["Привет! Меня зовут Алекс.", "Я учу русский язык.", "Чем ты любишь заниматься?"],
      turns: [
        {
          match: /зовут|я |меня|из |живу/i,
          replyRu: "Очень приятно! Ты так здорово говоришь по-русски! Давно учишь?",
          replyTranslit: "Ochen' priyatno! Ty tak zdorovo govorish' po-russki! Davno uchish'?",
          replyEn: "Nice to meet you! You speak Russian so well! Have you been learning long?",
          suggestions: ["Учу уже несколько месяцев.", "Только недавно начал(а).", "А ты любишь путешествовать?"],
          tip: "Use «по-русски» (adverb, hyphenated) with verbs like говорить, читать, понимать."
        },
        {
          match: /месяц|год|недел|дн|недавно|люблю|путешеств|музык|кино/i,
          replyRu: "Классно! Если хочешь, можем практиковать русский вместе за чашкой чая!",
          replyTranslit: "Klassno! Yesli khochesh', mozhem praktikovat' russkiy vmeste za chashkoy chaya!",
          replyEn: "Awesome! If you want, we can practice Russian together over a cup of tea!",
          suggestions: ["С удовольствием! Когда тебе удобно?", "Отличная идея!"],
          tip: "«С удовольствием!» is an everyday phrase meaning 'With pleasure!'"
        }
      ]
    },
    {
      id: "hotel",
      level: "A2",
      icon: "🏨",
      title: "Hotel Check-In",
      partnerRole: "Hotel Receptionist",
      openingRu: "Добрый вечер! Добро пожаловать в наш отель. У вас есть бронь?",
      openingTranslit: "Dobryy vecher! Dobro pozhalovat' v nash otel'. U vas yest' bron'?",
      openingEn: "Good evening! Welcome to our hotel. Do you have a reservation?",
      suggestions: ["Да, на моё имя. Номер на три ночи.", "Завтрак включён?", "Какой пароль от Wi-Fi?"],
      turns: [
        {
          match: /брон|да|имя|номер|ноч|паспорт/i,
          replyRu: "Нашла вашу бронь — номер с видом во двор на третьем этаже. Завтрак с семи до десяти утра.",
          replyTranslit: "Nashla vashu bron' — nomer s vidom vo dvor na tret'yem etazhe. Zavtrak s semi do desyati utra.",
          replyEn: "Found your booking — a room overlooking the courtyard on the third floor. Breakfast is from 7 to 10 AM.",
          suggestions: ["Спасибо! А где лифт?", "Пароль от Wi-Fi подскажете?", "Можно выехать попозже?"],
          tip: "Floor locations use на + Prepositional: «на третьем этаже» (on the third floor)."
        },
        {
          match: /вайфай|wi-fi|пароль|лифт|завтрак|спасибо/i,
          replyRu: "Лифт прямо за углом, а пароль написан на карточке от номера. Хорошего отдыха!",
          replyTranslit: "Lift pryamo za uglom, a parol' napisan na kartochke ot nomera. Khoroshego otdykha!",
          replyEn: "The elevator is right around the corner, and the password is written on your room keycard. Have a great stay!",
          suggestions: ["Большое спасибо!", "Спокойной ночи!"],
          tip: "«Хорошего отдыха!» = Enjoy your rest/stay! (Genitive wish)."
        }
      ]
    },
    {
      id: "doctor",
      level: "A2",
      icon: "🩺",
      title: "At the Pharmacy",
      partnerRole: "Pharmacist",
      openingRu: "Здравствуйте! Чем я могу вам помочь?",
      openingTranslit: "Zdravstvuyte! Chem ya mogu vam pomoch'?",
      openingEn: "Hello! How can I help you?",
      suggestions: ["У меня болит голова. Что вы посоветуете?", "Есть что-нибудь от простуды?", "Как часто нужно это принимать?"],
      turns: [
        {
          match: /болит|голов|горл|простуд|температур|кашел/i,
          replyRu: "Понимаю. Могу предложить эти таблетки и пастилки для горла. У вас нет аллергии?",
          replyTranslit: "Ponimayu. Mogu predlozhit' eti tabletki i pastilki dlya gorla. U vas net allergii?",
          replyEn: "I understand. I can offer these tablets and throat lozenges. Do you have any allergies?",
          suggestions: ["Нет, аллергии нет. Как принимать?", "Сколько это стоит?"],
          tip: "Remember «У меня болит + [Nominative]» for what hurts, and «У меня нет + [Genitive]» for what you don't have."
        },
        {
          match: /аллерг|принимать|раз|день|стоит|спасибо/i,
          replyRu: "Принимайте по одной таблетке два раза в день после еды. Выздоравливайте!",
          replyTranslit: "Prinimayte po odnoy tabletke dva raza v den' posle yedy. Vyzdoravlivayte!",
          replyEn: "Take one tablet twice a day after meals. Get well soon!",
          suggestions: ["Спасибо большое!", "Всего доброго!"],
          tip: "«Выздоравливайте!» is the warm Russian wish for 'Get well soon!'"
        }
      ]
    },
    {
      id: "job_interview",
      level: "B1",
      icon: "💼",
      title: "Informal Tech Chat",
      partnerRole: "Team Lead",
      openingRu: "Рад познакомиться! Расскажите немного о своём опыте и почему вам интересен наш проект.",
      openingTranslit: "Rad poznakomit'sya! Rasskazhite nemnogo o svoyom opyte i pochemu vam interesen nash proyekt.",
      openingEn: "Glad to meet you! Tell me a bit about your experience and why our project interests you.",
      suggestions: ["Я три года работаю с веб-приложениями.", "Мне нравится решать сложные задачи.", "Какие цели у команды на этот год?"],
      turns: [
        {
          match: /год|опыт|работ|проект|нравится|задач|разраб/i,
          replyRu: "Здорово! Мы сейчас как раз развиваем мобильное направление и ищем человека, который умеет работать самостоятельно.",
          replyTranslit: "Zdorovo! My seychas kak raz razvivayem mobil'noye napravleniye i ishchem cheloveka, kotoryy umeyet rabotat' samostoyatel'no.",
          replyEn: "Great! Right now we're expanding our mobile focus and looking for someone who can work independently.",
          suggestions: ["Мне как раз близок такой формат работы.", "Какие технологии вы используете?", "Спасибо за встречу!"],
          tip: "«О своём опыте» uses Prepositional case; «который» agrees in gender/number with «человека»."
        },
        {
          match: /технолог|формат|цел|команд|вопрос|спасибо/i,
          replyRu: "Мы используем TypeScript и активно автоматизируем тестирование. Спасибо за отличный разговор — свяжемся на этой неделе!",
          replyTranslit: "My ispol'zuyem TypeScript i aktivno avtomatiziruyem testirovaniye. Spasibo za otlichnyy razgovor — svyazhemsya na etoy nedele!",
          replyEn: "We use TypeScript and heavily automate testing. Thanks for a great chat — we'll be in touch this week!",
          suggestions: ["До связи! Хорошего дня."],
          tip: "«На этой неделе» uses на + Prepositional for 'this week'."
        }
      ]
    }
  ];

  function getScenarios() {
    return SCENARIOS;
  }

  function getScenario(id) {
    return SCENARIOS.find(s => s.id === id) || SCENARIOS[0];
  }

  function generateOfflineReply(scenarioId, userMessage, turnIndex = 0) {
    const scenario = getScenario(scenarioId);
    const text = String(userMessage || "").trim();
    const matched = scenario.turns.find(t => t.match.test(text));
    const fallback = scenario.turns[Math.min(turnIndex, scenario.turns.length - 1)] || scenario.turns[0];
    const chosen = matched || fallback;

    let feedback = chosen.tip || "";
    if (text && !/[а-яё]/i.test(text)) {
      feedback = "Tip: Try replying in Cyrillic (or tap a suggested Russian reply below) to build active recall. " + feedback;
    }

    return {
      replyRu: chosen.replyRu,
      replyTranslit: chosen.replyTranslit,
      replyTranslation: chosen.replyEn,
      feedback,
      suggestedReplies: chosen.suggestions || scenario.suggestions,
      source: "offline"
    };
  }

  async function sendTurn({ scenarioId, userMessage, history = [], turnIndex = 0, nativeLanguage = "en", supabaseClient = null, network = null }) {
    const scenario = getScenario(scenarioId);
    if (supabaseClient && typeof supabaseClient.functions?.invoke === "function") {
      try {
        const invokePromise = supabaseClient.functions.invoke("ai-roleplay", {
          body: {
            scenario: scenario.id,
            level: scenario.level,
            nativeLanguage,
            history: history.slice(-6),
            userMessage
          }
        });
        const res = network && typeof network.withTimeout === "function"
          ? await network.withTimeout(invokePromise, 20000, "Roleplay timed out.")
          : await invokePromise;
        if (res && !res.error && res.data && res.data.replyRu) {
          return { ...res.data, source: "ai" };
        }
      } catch {
        // Fall back smoothly to offline roleplay script
      }
    }
    return generateOfflineReply(scenarioId, userMessage, turnIndex);
  }

  return { SCENARIOS, getScenarios, getScenario, generateOfflineReply, sendTurn };
});
