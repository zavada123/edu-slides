import type { Scenario } from "./types.ts"

/**
 * Exercises for grade 4, topic «Графічні об'єкти на слайдах» (textbook «Інформатика 4», Корнієнко та ін., Ранок,
 * pp. 110–113): a callout with the words of a hero, the size and the place of a photo, an arrow turned towards a
 * picture, and a picture turned straight. The hero is the hamster Бублик from the lesson text.
 */
export const grade4Pictures: ReadonlyArray<Scenario> = [
  {
    id: "g4-hamster-says",
    grade: 4,
    title: "Бублик говорить",
    topic: "pictures",
    summary: "Намалювати виноску зі словами героя.",
    passports: ["inf4-25"],
    task: [
      "Відкрий вкладку «Вставлення», натисни «Фігури» і вибери «Виноска».",
      "Клацни двічі всередині виноски й надрукуй: Я люблю моркву!",
      "Перетягни виноску праворуч від Бублика, щоб вона його не закривала."
    ],
    start: [{ layout: "titleOnly", title: "Хом'як Бублик", pictures: [{ asset: "library:hamster", x: 100, y: 180, height: 280 }] }],
    goals: [
      {
        type: "shape",
        slides: 1,
        shape: "callout",
        text: "На слайді є виноска",
        hint: "Виноска — фігура з хвостиком. Вона є на вкладці «Вставлення» › «Фігури»."
      },
      {
        type: "shape",
        slides: 1,
        shape: "callout",
        contains: "люблю моркву",
        text: "У виносці слова «Я люблю моркву!»",
        hint: "Клацни двічі всередині виноски, щоб писати в ній. Слова мають бути саме у виносці, а не в окремому написі."
      },
      { type: "apart", slides: 1, text: "Виноска не закриває Бублика", hint: "Тягни виноску за її середину на вільне місце праворуч від Бублика." },
      { type: "inside", slides: 1 }
    ]
  },
  {
    id: "g4-hamster-fit",
    grade: 4,
    title: "Фото завелике",
    topic: "pictures",
    summary: "Зменшити фото без спотворення і перемістити його.",
    passports: ["inf4-25"],
    task: [
      "Фото Бублика завелике: воно залазить під виноску.",
      "Клацни по фото і потягни кутовий маркер до середини фото, щоб воно стало приблизно вдвічі меншим.",
      "Перетягни фото ліворуч, щоб виноску було добре видно.",
      "Бублик не має стати «товстим» чи «худим»."
    ],
    start: [
      {
        layout: "titleOnly",
        title: "Бублик обідає",
        pictures: [{ asset: "library:hamster", x: 180, y: 40, height: 480 }],
        shapes: [{ shape: "callout", text: "Де моя морква?", x: 580, y: 150, width: 320, height: 170, name: "Виноска", fill: "#ffffff" }]
      }
    ],
    goals: [
      {
        type: "picture",
        slides: 1,
        asset: "library:hamster",
        maxWidth: 300,
        text: "Фото Бублика стало приблизно вдвічі меншим",
        hint: "Тягни кутовий маркер до середини фото, доки фото не стане приблизно вдвічі меншим."
      },
      {
        type: "picture",
        slides: 1,
        asset: "library:hamster",
        keepRatio: true,
        text: "Бублик не сплющився",
        hint: "Тягни саме за кутовий маркер, а не за бічний: так пропорції не зміняться."
      },
      { type: "apart", slides: 1, text: "Фото не закриває виноску", hint: "Перетягни фото за його середину ліворуч, подалі від виноски." },
      { type: "inside", slides: 1 }
    ]
  },
  {
    id: "g4-arrow-bowl",
    grade: 4,
    title: "Стрілка до миски",
    topic: "pictures",
    summary: "Намалювати стрілку, повернути її і змінити колір.",
    passports: ["inf4-25"],
    task: [
      "Відкрий «Вставлення» › «Фігури» і вибери «Стрілка».",
      "Перетягни стрілку так, щоб її хвіст був біля Бублика.",
      "Потягни круглий маркер над рамкою і поверни стрілку так, щоб вона показувала на миску.",
      "Якщо стрілка закоротка, подовж її маркером, щоб вістря дійшло до миски.",
      "На вкладці «Основне» натисни «Заливка» і вибери червоний колір."
    ],
    start: [
      {
        layout: "titleOnly",
        title: "Де обід Бублика?",
        pictures: [
          { asset: "library:hamster", x: 700, y: 130, height: 180 },
          { asset: "library:bowl", x: 120, y: 380, height: 130 }
        ]
      }
    ],
    goals: [
      { type: "arrow", slides: 1, from: "library:hamster", to: "library:bowl" },
      {
        type: "shape",
        slides: 1,
        shape: "arrow",
        fill: "#dc2626",
        text: "Стрілка червона",
        hint: "Виділи стрілку. Потім на вкладці «Основне» натисни «Заливка» і вибери червоний колір."
      },
      { type: "inside", slides: 1 }
    ]
  },
  {
    id: "g4-rocket-up",
    grade: 4,
    title: "Ракета злітає",
    topic: "pictures",
    summary: "Повернути малюнок і додати ще один.",
    passports: ["inf4-25"],
    task: [
      "Ракета лежить на боці. Клацни по ній і потягни круглий маркер обертання, щоб ракета летіла носом угору.",
      "Встав малюнок «Планета»: «Вставлення» › «Малюнок», альбом «Космос».",
      "Перетягни планету так, щоб вона не закривала ракету й не виходила за край слайда. Якщо місця мало, зменш планету кутовим маркером."
    ],
    start: [
      { layout: "titleOnly", title: "Політ у космос", background: "#9ed8f5", pictures: [{ asset: "library:rocket", x: 560, y: 220, height: 300, rotation: 90 }] }
    ],
    goals: [
      {
        type: "picture",
        slides: 1,
        asset: "library:rocket",
        rotation: 0,
        text: "Ракета летить носом угору",
        hint: "Круглий маркер обертання є над рамкою ракети. Тягни його, доки ракета не стане рівно, носом угору."
      },
      { type: "picture", slides: 1, asset: "library:planet", hint: "На вкладці «Вставлення» натисни «Малюнок» і в альбомі «Космос» вибери «Планета»." },
      { type: "apart", slides: 1, text: "Планета не закриває ракету", hint: "Перетягни планету на вільне місце. Якщо вона завелика, зменш її кутовим маркером." },
      { type: "inside", slides: 1 }
    ]
  }
]
