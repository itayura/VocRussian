/* 12 graded offline Russian mini-stories & dialogues (A1, A2, B1).
   Every Russian word can be tapped for instant gloss, audio, and 1-click SRS saving. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.RussianStories = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  const STORIES = [
    {
      id: "story_morning_coffee",
      unitId: "unit_1",
      level: "A1",
      icon: "☕",
      title: "Утренний кофе",
      subtitle: "Morning coffee in a quiet neighborhood café.",
      lines: [
        { speaker: "Аня", ru: "Доброе утро! Можно один кофе с молоком, пожалуйста?", translit: "Dobroye utro! Mozhno odin kofe s molokom, pozhaluysta?", en: "Good morning! Could I have one coffee with milk, please?" },
        { speaker: "Бариста", ru: "Доброе утро! Большой или маленький?", translit: "Dobroye utro! Bol'shoy ili malen'kiy?", en: "Good morning! Large or small?" },
        { speaker: "Аня", ru: "Маленький, без сахара. И один круассан.", translit: "Malen'kiy, bez sakhara. I odin kruassan.", en: "Small, without sugar. And one croissant." },
        { speaker: "Бариста", ru: "Хорошо. Это будет триста рублей.", translit: "Khorosho. Eto budet trista rubley.", en: "Okay. That will be three hundred rubles." }
      ],
      glossary: [
        { word: "утро", base: "у́тро", en: "morning", pos: "noun" },
        { word: "молоко", base: "молоко́", en: "milk", pos: "noun" },
        { word: "большой", base: "большо́й", en: "big / large", pos: "adjective" },
        { word: "маленький", base: "ма́ленький", en: "small", pos: "adjective" },
        { word: "сахар", base: "са́хар", en: "sugar", pos: "noun" }
      ],
      questions: [
        {
          prompt: "How does Anya want her coffee?",
          choices: ["Small, with milk and no sugar", "Large, with sugar", "Small, black with sugar", "Large, with milk"],
          answer: "Small, with milk and no sugar",
          explanation: "She asks for «кофе с молоком» (with milk), «маленький» (small), and «без сахара» (without sugar)."
        },
        {
          prompt: "What else does she order?",
          choices: ["A croissant", "Tea", "Water", "A sandwich"],
          answer: "A croissant",
          explanation: "«И один круассан» means «and one croissant»."
        }
      ]
    },
    {
      id: "story_new_neighbor",
      unitId: "unit_2",
      level: "A1",
      icon: "🏠",
      title: "Новый сосед",
      subtitle: "Meeting a neighbor in the apartment hallway.",
      lines: [
        { speaker: "Максим", ru: "Здравствуйте! Меня зовут Максим. Я живу здесь, в пятой квартире.", translit: "Zdravstvuyte! Menya zovut Maksim. Ya zhivu zdes', v pyatoy kvartire.", en: "Hello! My name is Maxim. I live here, in apartment five." },
        { speaker: "Лена", ru: "Очень приятно, Максим! Я Лена. Вы недавно переехали?", translit: "Ochen' priyatno, Maksim! Ya Lena. Vy nedavno pereyekhali?", en: "Nice to meet you, Maxim! I'm Lena. Did you move in recently?" },
        { speaker: "Максим", ru: "Да, вчера. Я работаю программистом и очень люблю тишину.", translit: "Da, vchera. Ya rabotayu programmistom i ochen' lyublyu tishinu.", en: "Yes, yesterday. I work as a programmer and really love quiet." },
        { speaker: "Лена", ru: "Здесь очень спокойный дом. Добро пожаловать!", translit: "Zdes' ochen' spokoynyy dom. Dobro pozhalovat'!", en: "This is a very calm building. Welcome!" }
      ],
      glossary: [
        { word: "сосед", base: "сосе́д", en: "neighbor", pos: "noun" },
        { word: "квартира", base: "кварти́ра", en: "apartment", pos: "noun" },
        { word: "вчера", base: "вчера́", en: "yesterday", pos: "adverb" },
        { word: "тишина", base: "тишина́", en: "quiet / silence", pos: "noun" },
        { word: "дом", base: "дом", en: "house / building", pos: "noun" }
      ],
      questions: [
        {
          prompt: "Where does Maxim live?",
          choices: ["In apartment 5", "In apartment 1", "In another city", "On the fifth street"],
          answer: "In apartment 5",
          explanation: "«В пятой квартире» uses the Prepositional case for apartment number five."
        },
        {
          prompt: "When did Maxim move in?",
          choices: ["Yesterday", "Last month", "Today", "Last year"],
          answer: "Yesterday",
          explanation: "«Да, вчера» means «Yes, yesterday»."
        }
      ]
    },
    {
      id: "story_family_dinner",
      unitId: "unit_3",
      level: "A1",
      icon: "🍲",
      title: "Семейный ужин",
      subtitle: "Preparing dinner together at home.",
      lines: [
        { speaker: "Мама", ru: "Что мы готовим сегодня на ужин?", translit: "Chto my gotovim segodnya na uzhin?", en: "What are we cooking for dinner today?" },
        { speaker: "Дима", ru: "Давай сделаем борщ и свежий салат.", translit: "Davay sdelayem borshch i svezhiy salat.", en: "Let's make borscht and a fresh salad." },
        { speaker: "Мама", ru: "Отличная идея! У нас есть хлеб, картошка и помидоры, но нет сметаны.", translit: "Otlichnaya ideya! U nas yest' khleb, kartoshka i pomidory, no net smetany.", en: "Great idea! We have bread, potatoes, and tomatoes, but we have no sour cream." },
        { speaker: "Дима", ru: "Я быстро схожу в магазин на углу.", translit: "Ya bystro skhozhu v magazin na uglu.", en: "I'll quickly pop into the store on the corner." }
      ],
      glossary: [
        { word: "ужин", base: "у́жин", en: "dinner", pos: "noun" },
        { word: "хлеб", base: "хлеб", en: "bread", pos: "noun" },
        { word: "сметана", base: "смета́на", en: "sour cream", pos: "noun" },
        { word: "магазин", base: "магази́н", en: "shop / store", pos: "noun" },
        { word: "быстро", base: "бы́стро", en: "quickly", pos: "adverb" }
      ],
      questions: [
        {
          prompt: "What ingredient is missing for dinner?",
          choices: ["Sour cream", "Bread", "Tomatoes", "Potatoes"],
          answer: "Sour cream",
          explanation: "«Но нет сметаны» — after «нет», сметана takes the Genitive ending -ы."
        },
        {
          prompt: "Where is Dima going?",
          choices: ["To the shop on the corner", "To a restaurant", "To his friend's house", "To the park"],
          answer: "To the shop on the corner",
          explanation: "«В магазин на углу» means to the store on the corner."
        }
      ]
    },
    {
      id: "story_lost_in_city",
      unitId: "unit_4",
      level: "A1",
      icon: "🚇",
      title: "Где метро?",
      subtitle: "Asking a passerby for directions.",
      lines: [
        { speaker: "Турист", ru: "Извините, пожалуйста, вы не подскажете, где ближайшая станция метро?", translit: "Izvinite, pozhaluysta, vy ne podskazhete, gde blizhayshaya stantsiya metro?", en: "Excuse me, could you tell me where the nearest metro station is?" },
        { speaker: "Прохожий", ru: "Идите прямо два квартала, потом поверните налево.", translit: "Idite pryamo dva kvartala, potom povernite nalevo.", en: "Go straight two blocks, then turn left." },
        { speaker: "Турист", ru: "Это далеко отсюда?", translit: "Eto daleko otsyuda?", en: "Is it far from here?" },
        { speaker: "Прохожий", ru: "Нет, совсем близко — пять минут пешком.", translit: "Net, sovsem blizko — pyat' minut peshkom.", en: "No, very close — five minutes on foot." }
      ],
      glossary: [
        { word: "прямо", base: "пря́мо", en: "straight ahead", pos: "adverb" },
        { word: "налево", base: "нале́во", en: "to the left", pos: "adverb" },
        { word: "далеко", base: "далеко́", en: "far", pos: "adverb" },
        { word: "близко", base: "бли́зко", en: "near / close", pos: "adverb" },
        { word: "пешком", base: "пешко́м", en: "on foot", pos: "adverb" }
      ],
      questions: [
        {
          prompt: "Which direction should the tourist turn after two blocks?",
          choices: ["Left", "Right", "Back", "Upstairs"],
          answer: "Left",
          explanation: "«Поверните налево» means «turn left»."
        },
        {
          prompt: "How long is the walk?",
          choices: ["5 minutes on foot", "15 minutes by bus", "20 minutes on foot", "2 minutes by metro"],
          answer: "5 minutes on foot",
          explanation: "«Пять минут пешком» means five minutes walking."
        }
      ]
    },
    {
      id: "story_weather_plans",
      unitId: "unit_5",
      level: "A1",
      icon: "🌦️",
      title: "Погода на выходные",
      subtitle: "Checking the weekend forecast with a friend.",
      lines: [
        { speaker: "Иван", ru: "Какая сегодня погода? Холодно?", translit: "Kakaya segodnya pogoda? Kholodno?", en: "What's the weather like today? Is it cold?" },
        { speaker: "Оля", ru: "Нет, сегодня тепло и светит солнце. Но завтра обещают дождь.", translit: "Net, segodnya teplo i svetit solntse. No zavtra obeshchayut dozhd'.", en: "No, today it's warm and the sun is shining. But tomorrow they forecast rain." },
        { speaker: "Иван", ru: "Тогда давай погуляем в парке сегодня вечером, а завтра посмотрим фильм дома.", translit: "Togda davay pogulyayem v parke segodnya vecherom, a zavtra posmotrim fil'm doma.", en: "Then let's walk in the park this evening, and tomorrow watch a movie at home." },
        { speaker: "Оля", ru: "Договорились! Я возьму тёплый шарф на всякий случай.", translit: "Dogovorilis'! Ya voz'mu tyoplyy sharf na vsyakiy sluchay.", en: "Deal! I'll take a warm scarf just in case." }
      ],
      glossary: [
        { word: "погода", base: "пого́да", en: "weather", pos: "noun" },
        { word: "солнце", base: "со́лнце", en: "sun", pos: "noun" },
        { word: "дождь", base: "дождь", en: "rain", pos: "noun" },
        { word: "завтра", base: "за́втра", en: "tomorrow", pos: "adverb" },
        { word: "парк", base: "парк", en: "park", pos: "noun" }
      ],
      questions: [
        {
          prompt: "What weather is expected tomorrow?",
          choices: ["Rain", "Snow", "Hot sun", "Strong wind"],
          answer: "Rain",
          explanation: "«Завтра обещают дождь» means rain is forecast for tomorrow."
        },
        {
          prompt: "What do they decide to do tomorrow?",
          choices: ["Watch a movie at home", "Go to the park", "Buy a scarf", "Travel by train"],
          answer: "Watch a movie at home",
          explanation: "«А завтра посмотрим фильм дома» means «and tomorrow we'll watch a movie at home»."
        }
      ]
    },
    {
      id: "story_bookshop",
      unitId: "unit_6",
      level: "A2",
      icon: "📚",
      title: "В книжном магазине",
      subtitle: "Buying a gift for a friend who loves history.",
      lines: [
        { speaker: "Покупатель", ru: "Здравствуйте! Я ищу интересную книгу в подарок другу.", translit: "Zdravstvuyte! Ya ishchu interesnuyu knigu v podarok drugu.", en: "Hello! I'm looking for an interesting book as a gift for a friend." },
        { speaker: "Продавец", ru: "А что ваш друг обычно читает? Романы, биографии или историю?", translit: "A chto vash drug obychno chitayet? Romany, biografii ili istoriyu?", en: "What does your friend usually read? Novels, biographies, or history?" },
        { speaker: "Покупатель", ru: "Ему очень нравится история Санкт-Петербурга.", translit: "Yemu ochen' nravitsya istoriya Sankt-Peterburga.", en: "He really likes the history of Saint Petersburg." },
        { speaker: "Продавец", ru: "Тогда посмотрите на это издание с фотографиями. Оно недавно вышло.", translit: "Togda posmotrite na eto izdaniye s fotografiyami. Ono nedavno vyshlo.", en: "Then look at this edition with photographs. It came out recently." }
      ],
      glossary: [
        { word: "искать", base: "иска́ть", en: "to look for", pos: "verb" },
        { word: "подарок", base: "пода́рок", en: "gift / present", pos: "noun" },
        { word: "друг", base: "друг", en: "friend", pos: "noun" },
        { word: "история", base: "исто́рия", en: "history / story", pos: "noun" },
        { word: "нравиться", base: "нра́виться", en: "to like (appeal to)", pos: "verb" }
      ],
      questions: [
        {
          prompt: "Why does «другу» take the ending -у?",
          choices: ["Dative case (recipient of the gift)", "Genitive plural", "Prepositional location", "Accusative direct object"],
          answer: "Dative case (recipient of the gift)",
          explanation: "«В подарок другу» = a gift *for* a friend (Dative case)."
        },
        {
          prompt: "What makes the recommended edition special?",
          choices: ["It has photographs and came out recently", "It is a pocket dictionary", "It is free with any purchase", "It is written in verse"],
          answer: "It has photographs and came out recently",
          explanation: "«Издание с фотографиями. Оно недавно вышло»."
        }
      ]
    },
    {
      id: "story_doctor_visit",
      unitId: "unit_7",
      level: "A2",
      icon: "🩺",
      title: "У врача",
      subtitle: "Describing symptoms and getting advice.",
      lines: [
        { speaker: "Врач", ru: "На что вы жалуетесь? Что у вас болит?", translit: "Na chto vy zhaluyetes'? Chto u vas bolit?", en: "What are your symptoms? What hurts?" },
        { speaker: "Пациент", ru: "У меня с утра болит горло и немного поднялась температура.", translit: "U menya s utra bolit gorlo i nemnogo podnyalas' temperatura.", en: "My throat has hurt since morning and my temperature went up a little." },
        { speaker: "Врач", ru: "Откройте рот, пожалуйста. Это обычная простуда. Пейте больше тёплого чая и отдыхайте три дня.", translit: "Otkroyte rot, pozhaluysta. Eto obychnaya prostuda. Peyte bol'she tyoplogo chaya i otdykhayte tri dnya.", en: "Open your mouth, please. It's a common cold. Drink more warm tea and rest for three days." },
        { speaker: "Пациент", ru: "Спасибо, доктор! А в пятницу я уже смогу пойти на работу?", translit: "Spasibo, doktor! A v pyatnitsu ya uzhe smogu poyti na rabotu?", en: "Thank you, doctor! Will I be able to go to work on Friday?" }
      ],
      glossary: [
        { word: "болеть", base: "боле́ть", en: "to hurt / be sick", pos: "verb" },
        { word: "горло", base: "го́рло", en: "throat", pos: "noun" },
        { word: "простуда", base: "просту́да", en: "common cold", pos: "noun" },
        { word: "отдыхать", base: "отдыха́ть", en: "to rest", pos: "verb" },
        { word: "пятница", base: "пя́тница", en: "Friday", pos: "noun" }
      ],
      questions: [
        {
          prompt: "What are the patient's symptoms?",
          choices: ["Sore throat and a slight fever", "Toothache and cough", "Broken arm", "Headache only"],
          answer: "Sore throat and a slight fever",
          explanation: "«Болит горло» (throat hurts) and «поднялась температура» (fever rose)."
        },
        {
          prompt: "How many days should the patient rest?",
          choices: ["Three days", "Seven days", "One hour", "Two weeks"],
          answer: "Three days",
          explanation: "«Отдыхайте три дня» — after 2, 3, 4 Russian uses Genitive singular «дня»."
        }
      ]
    },
    {
      id: "story_train_kazan",
      unitId: "unit_8",
      level: "A2",
      icon: "🚄",
      title: "Поездка в Казань",
      subtitle: "Boarding an overnight train and chatting in the compartment.",
      lines: [
        { speaker: "Пассажир", ru: "Простите, это ваше место у окна?", translit: "Prostite, eto vashe mesto u okna?", en: "Excuse me, is this your seat by the window?" },
        { speaker: "Сосед", ru: "Нет, моё место наверху. Вы тоже едете до Казани?", translit: "Net, moyo mesto naverkhu. Vy tozhe yedete do Kazani?", en: "No, my berth is on top. Are you also traveling to Kazan?" },
        { speaker: "Пассажир", ru: "Да, впервые! Я давно мечтал увидеть Казанский кремль и попробовать эчпочмак.", translit: "Da, vpervyye! Ya davno mechtal uvidet' Kazanskiy kreml' i poprobovat' echpochmak.", en: "Yes, for the first time! I've long dreamed of seeing the Kazan Kremlin and trying echpochmak." },
        { speaker: "Сосед", ru: "Тогда утром обязательно прогуляйтесь по улице Баумана.", translit: "Togda utrom obyazatel'no progulyaytes' po ulitse Baumana.", en: "Then in the morning definitely take a walk along Bauman Street." }
      ],
      glossary: [
        { word: "поездка", base: "пое́здка", en: "trip / journey", pos: "noun" },
        { word: "место", base: "ме́сто", en: "seat / place", pos: "noun" },
        { word: "окно", base: "окно́", en: "window", pos: "noun" },
        { word: "впервые", base: "впервы́е", en: "for the first time", pos: "adverb" },
        { word: "мечтать", base: "мечта́ть", en: "to dream", pos: "verb" }
      ],
      questions: [
        {
          prompt: "Why is the passenger using «едете» instead of «идёте»?",
          choices: ["Traveling by transport (train)", "Walking on foot", "Making a habitual round trip", "Flying by plane only"],
          answer: "Traveling by transport (train)",
          explanation: "Ехать / едете is used for movement by vehicle/transport; идти is on foot."
        },
        {
          prompt: "What does the neighbor recommend doing in the morning?",
          choices: ["Walking along Bauman Street", "Taking a taxi back", "Sleeping until noon", "Visiting a museum only"],
          answer: "Walking along Bauman Street",
          explanation: "«Утром обязательно прогуляйтесь по улице Баумана»."
        }
      ]
    },
    {
      id: "story_new_hobby",
      unitId: "unit_9",
      level: "B1",
      icon: "🎸",
      title: "Новое увлечение",
      subtitle: "How ten minutes a day builds real skill.",
      lines: [
        { speaker: "Кирилл", ru: "Ты всё ещё занимаешься русским каждый день?", translit: "Ty vsyo yeshchyo zanimayesh'sya russkim kazhdyy den'?", en: "Are you still studying Russian every day?" },
        { speaker: "Маша", ru: "Да, уже четыре месяца. Раньше я учила слова только перед поездками, а потом всё забывала.", translit: "Da, uzhe chetyre mesyatsa. Ran'she ya uchila slova tol'ko pered poyezdkami, a potom vsyo zabyvala.", en: "Yes, for four months already. Before, I only studied words before trips and then forgot everything." },
        { speaker: "Кирилл", ru: "И что изменилось?", translit: "I chto izmenilos'?", en: "And what changed?" },
        { speaker: "Маша", ru: "Я стала повторять карточки по десять минут утром с кофе. Теперь я уже понимаю короткие рассказы без словаря.", translit: "Ya stala povtoryat' kartochki po desyat' minut utrom s kofe. Teper' ya uzhe ponimayu korotkiye rasskazy bez slovarya.", en: "I started reviewing flashcards for ten minutes in the morning with coffee. Now I already understand short stories without a dictionary." }
      ],
      glossary: [
        { word: "увлечение", base: "увлече́ние", en: "hobby / passion", pos: "noun" },
        { word: "заниматься", base: "занима́ться", en: "to study / practice (+ Inst.)", pos: "verb" },
        { word: "забывать", base: "забыва́ть", en: "to forget", pos: "verb" },
        { word: "повторять", base: "повторя́ть", en: "to review / repeat", pos: "verb" },
        { word: "словарь", base: "слова́рь", en: "dictionary", pos: "noun" }
      ],
      questions: [
        {
          prompt: "Why does «русским» appear in the Instrumental case?",
          choices: ["The verb «заниматься» requires Instrumental", "It is the subject of the sentence", "After the preposition «без»", "Plural Nominative ending"],
          answer: "The verb «заниматься» requires Instrumental",
          explanation: "Заниматься чем? — русским (языком), спортом, музыкой."
        },
        {
          prompt: "What habit helped Masha remember words?",
          choices: ["Reviewing flashcards 10 minutes each morning", "Cramming right before trips", "Memorizing 100 words once a month", "Reading only dictionaries"],
          answer: "Reviewing flashcards 10 minutes each morning",
          explanation: "Consistent small daily reviews replaced cramming."
        }
      ]
    },
    {
      id: "story_remote_work",
      unitId: "unit_10",
      level: "B1",
      icon: "💻",
      title: "Работа из кофейни",
      subtitle: "Balancing focus and team calls while working remotely.",
      lines: [
        { speaker: "Наташа", ru: "Как тебе удаётся сосредоточиться, когда вокруг столько людей?", translit: "Kak tebe udayotsya sosredotochit'sya, kogda vokrug stol'ko lyudey?", en: "How do you manage to focus when there are so many people around?" },
        { speaker: "Артём", ru: "Если мне нужно написать сложный отчёт, я надеваю наушники и включаю инструментальную музыку.", translit: "Yesli mne nuzhno napisat' slozhnyy otchyot, ya nadevayu naushniki i vklyuchayu instrumental'nuyu muzyku.", en: "If I need to write a complex report, I put on headphones and turn on instrumental music." },
        { speaker: "Наташа", ru: "А если у тебя созвон с коллегами?", translit: "A yesli u tebya sozvon s kollegami?", en: "And what if you have a call with colleagues?" },
        { speaker: "Артём", ru: "Тогда я обязательно возвращаюсь домой, чтобы никому не мешать и спокойно обсудить все детали.", translit: "Togda ya obyazatel'no vozvrashchayus' domoy, chtoby nikomu ne meshat' i spokoyno obsudit' vse detali.", en: "Then I definitely go back home so as not to disturb anyone and calmly discuss all the details." }
      ],
      glossary: [
        { word: "сосредоточиться", base: "сосредото́читься", en: "to concentrate", pos: "verb" },
        { word: "отчёт", base: "отчёт", en: "report", pos: "noun" },
        { word: "наушники", base: "нау́шники", en: "headphones", pos: "noun" },
        { word: "мешать", base: "меша́ть", en: "to disturb / bother (+ Dat.)", pos: "verb" },
        { word: "обсудить", base: "обсуди́ть", en: "to discuss (pfv.)", pos: "verb" }
      ],
      questions: [
        {
          prompt: "Why does Artyom use the perfective «написать» and «обсудить»?",
          choices: ["He refers to completing a specific report or discussion", "He emphasizes an ongoing habit", "Because both are past tense", "Russian only has perfective verbs for work"],
          answer: "He refers to completing a specific report or discussion",
          explanation: "Perfective infinitives focus on getting the task done (result)."
        },
        {
          prompt: "What does Artyom do for team calls?",
          choices: ["Returns home so he doesn't disturb anyone", "Speaks loudly in the café", "Cancels the call", "Uses chat only"],
          answer: "Returns home so he doesn't disturb anyone",
          explanation: "«Возвращаюсь домой, чтобы никому не мешать»."
        }
      ]
    },
    {
      id: "story_night_trains_culture",
      unitId: "unit_11",
      level: "B1",
      icon: "🫖",
      title: "Чай в подстаканнике",
      subtitle: "A classic Russian railway tradition.",
      lines: [
        { speaker: "Рассказ", ru: "В российских поездах дальнего следования есть особая традиция — пить горячий чай из стакана в металлическом подстаканнике.", translit: "V rossiyskikh poyezdakh dal'nego sledovaniya yest' osobaya traditsiya — pit' goryachiy chay iz stakana v metallicheskom podstakannike.", en: "On Russian long-distance trains there is a special tradition — drinking hot tea from a glass in a metal glass-holder." },
        { speaker: "Рассказ", ru: "Этот предмет появился ещё в конце девятнадцатого века, чтобы горячий стакан не обжигал руки и не падал во время движения.", translit: "Etot predmet poyavilsya yeshchyo v kontse devyatnadtsatogo veka, chtoby goryachiy stakan ne obzhigal ruki i ne padal vo vremya dvizheniya.", en: "This item appeared back at the end of the nineteenth century so a hot glass wouldn't burn hands or fall while moving." },
        { speaker: "Рассказ", ru: "Даже сегодня, когда поезд тихо стучит по рельсам, многие пассажиры первым делом просят у проводника чай с лимоном.", translit: "Dazhe segodnya, kogda poyezd tikho stuchit po rel'sam, mnogiye passazhiry pervym delom prosyat u provodnika chay s limonom.", en: "Even today, as the train quietly clicks along the rails, many passengers first ask the attendant for tea with lemon." }
      ],
      glossary: [
        { word: "подстаканник", base: "подстака́нник", en: "metal glass holder", pos: "noun" },
        { word: "традиция", base: "тради́ция", en: "tradition", pos: "noun" },
        { word: "век", base: "век", en: "century", pos: "noun" },
        { word: "движение", base: "движе́ние", en: "movement / motion", pos: "noun" },
        { word: "проводник", base: "проводни́к", en: "train attendant", pos: "noun" }
      ],
      questions: [
        {
          prompt: "Why were metal glass-holders originally introduced?",
          choices: ["To keep hot glasses from burning hands or tipping over", "To keep iced drinks cold", "Only as souvenirs for tourists", "To replace tickets"],
          answer: "To keep hot glasses from burning hands or tipping over",
          explanation: "«Чтобы горячий стакан не обжигал руки и не падал во время движения»."
        },
        {
          prompt: "Who do passengers ask for tea on the train?",
          choices: ["The train attendant (проводник)", "The station cashier", "The driver", "A taxi driver"],
          answer: "The train attendant (проводник)",
          explanation: "«Просят у проводника» = ask the attendant (у + Genitive)."
        }
      ]
    },
    {
      id: "story_unexpected_rain",
      unitId: "unit_12",
      level: "B1",
      icon: "☂️",
      title: "Неожиданный ливень",
      subtitle: "Changing plans gracefully when a sudden downpour hits.",
      lines: [
        { speaker: "Света", ru: "Смотри, какой ливень начался! А мы ведь хотели дойти до набережной.", translit: "Smotri, kakoy liven' nachalsya! A my ved' khoteli doyti do naberezhnoy.", en: "Look what a downpour started! And we wanted to walk all the way to the embankment." },
        { speaker: "Павел", ru: "Ничего страшного. Если бы мы вышли на десять минут раньше, промокли бы до нитки.", translit: "Nichego strashnogo. Yesli by my vyshli na desyat' minut ran'she, promokli by do nitki.", en: "No worries. If we had left ten minutes earlier, we would have gotten soaked to the bone." },
        { speaker: "Света", ru: "Правда! Зайдём пока в ту галерею через дорогу — там как раз открылась новая выставка.", translit: "Pravda! Zaydyom poka v tu galereyu cherez dorogu — tam kak raz otkrylas' novaya vystavka.", en: "True! Let's step into that gallery across the street for now — a new exhibition just opened there." },
        { speaker: "Павел", ru: "Отличный план. К тому же через полчаса тучи уже пройдут.", translit: "Otlichnyy plan. K tomu zhe cherez polchasa tuchi uzhe proydut.", en: "Great plan. Besides, in half an hour the clouds will already pass." }
      ],
      glossary: [
        { word: "ливень", base: "ли́вень", en: "heavy downpour", pos: "noun" },
        { word: "набережная", base: "на́бережная", en: "embankment / waterfront", pos: "noun" },
        { word: "промокнуть", base: "промо́кнуть", en: "to get soaked", pos: "verb" },
        { word: "выставка", base: "вы́ставка", en: "exhibition", pos: "noun" },
        { word: "через", base: "че́рез", en: "across / in (time)", pos: "preposition" }
      ],
      questions: [
        {
          prompt: "What does «дойти» add compared to «идти»?",
          choices: ["Reaching a destination (prefix до-)", "Walking backwards", "Walking around aimlessly", "Walking away quickly"],
          answer: "Reaching a destination (prefix до-)",
          explanation: "The prefix до- + motion verb means reaching a goal or endpoint."
        },
        {
          prompt: "What conditional construction appears in Pavel's reply?",
          choices: ["Если бы + past tense (hypothetical 'if we had...')", "Present imperative only", "Future with буду", "Gerund clause"],
          answer: "Если бы + past tense (hypothetical 'if we had...')",
          explanation: "«Если бы мы вышли..., промокли бы...» expresses a counterfactual conditional."
        }
      ]
    }
  ];

  function getAll() {
    return STORIES;
  }

  function getById(id) {
    return STORIES.find(s => s.id === id) || null;
  }

  function getByLevel(level) {
    return level && level !== "all" ? STORIES.filter(s => s.level === level) : STORIES;
  }

  return { STORIES, getAll, getById, getByLevel };
});
