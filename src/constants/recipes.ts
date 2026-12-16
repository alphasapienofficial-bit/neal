// The recipes that ship with the app. Text in {braces} is highlighted; {qty|name} shows both.
import { Recipe } from './types';

export const RECIPES: Recipe[] = [
  {
    "id": "r1",
    "name": "Protein Oatmeal",
    "type": "veg",
    "meta": "Breakfast · one pot · 10 min · serves 1 · about 420 kcal, 30 g protein",
    "ingredients": [
      [
        "Rolled Oats",
        "40 g"
      ],
      [
        "Milk",
        "200 ml"
      ],
      [
        "Water",
        "100 ml"
      ],
      [
        "Whey Protein",
        "1 scoop (30 g)"
      ],
      [
        "Banana",
        "½, sliced"
      ],
      [
        "Chia Seeds",
        "1 tsp"
      ],
      [
        "Cinnamon",
        "A pinch"
      ],
      [
        "Honey",
        "1 tsp (optional)"
      ]
    ],
    "steps": [
      [
        "Cook the Oats",
        "Simmer {40 g|Oats} in {200 ml|Milk} and {100 ml|Water} for 4–5 minutes, stirring, until thick and creamy."
      ],
      [
        "Add Protein",
        "Take it off the heat and let it cool for a minute. Stir in {1 scoop|Whey} so it doesn't clump."
      ],
      [
        "Top & Serve",
        "Top with {½|Banana}, {1 tsp|Chia seeds}, {a pinch|Cinnamon} and {1 tsp|Honey} if you like it sweeter."
      ]
    ],
    "serve": "Whey goes in off the heat, as boiling makes it grainy."
  },
  {
    "id": "r2",
    "name": "Greek Yogurt Muesli Bowl",
    "type": "veg",
    "meta": "Breakfast or a light dinner · no cooking · 10 min soak · serves 1 · about 470 kcal, 36 g protein",
    "ingredients": [
      [
        "Greek Yogurt",
        "150 g, plain"
      ],
      [
        "Whey Protein",
        "30 g, vanilla"
      ],
      [
        "Milk",
        "A splash"
      ],
      [
        "Muesli",
        "35 g"
      ],
      [
        "Chia Seeds",
        "1 tbsp"
      ],
      [
        "Berries",
        "50 g"
      ],
      [
        "Banana",
        "½, sliced"
      ],
      [
        "Honey",
        "1 tsp (optional)"
      ]
    ],
    "steps": [
      [
        "Whisk",
        "Whisk {30 g|Whey} into {150 g|Greek yogurt} with {a splash|Milk} until smooth."
      ],
      [
        "Add Muesli",
        "Stir in {35 g|Muesli} and {1 tbsp|Chia seeds}."
      ],
      [
        "Top & Soak",
        "Fold in {50 g|Berries} and {½|Banana}, drizzle {1 tsp|Honey} if you like. Rest 10 minutes, then eat."
      ]
    ],
    "serve": "The rest lets the chia and muesli soften."
  },
  {
    "id": "r3",
    "name": "Chicken Salad, Thousand Island",
    "type": "nonveg",
    "meta": "Lunch or dinner · grilled chicken · 20 min · serves 1 · about 410 kcal, 40 g protein",
    "ingredients": [
      [
        "Chicken Breast",
        "150 g, boneless"
      ],
      [
        "Salt",
        "¼ tsp"
      ],
      [
        "Black Pepper",
        "½ tsp"
      ],
      [
        "Paprika",
        "½ tsp"
      ],
      [
        "Olive Oil",
        "1 tsp"
      ],
      [
        "Romaine Lettuce",
        "2 cups, chopped"
      ],
      [
        "Cherry Tomatoes",
        "8, halved"
      ],
      [
        "Cucumber",
        "½, sliced"
      ],
      [
        "Red Onion",
        "¼, thinly sliced"
      ],
      [
        "Sweet Corn",
        "2 tbsp"
      ],
      [
        "#",
        "Thousand Island dressing"
      ],
      [
        "Greek Yogurt",
        "2 tbsp"
      ],
      [
        "Light Mayonnaise",
        "1 tbsp"
      ],
      [
        "Tomato Ketchup",
        "1 tbsp"
      ],
      [
        "Pickle Relish or Gherkins",
        "1 tsp, finely chopped"
      ],
      [
        "Lemon Juice",
        "1 tsp"
      ]
    ],
    "steps": [
      [
        "Season",
        "Rub {150 g|Chicken} with {¼ tsp|Salt}, {½ tsp|Black pepper}, {½ tsp|Paprika} and {1 tsp|Olive oil}."
      ],
      [
        "Grill",
        "Cook in a hot pan or grill for 5–6 minutes a side until no pink is left. Rest 3 minutes, then slice."
      ],
      [
        "Dressing",
        "Stir together {2 tbsp|Greek yogurt}, {1 tbsp|Light mayonnaise}, {1 tbsp|Ketchup}, {1 tsp|Relish} and {1 tsp|Lemon juice}."
      ],
      [
        "Toss",
        "Toss {2 cups|Lettuce}, {8|Cherry tomatoes}, {½|Cucumber}, {¼|Red onion} and {2 tbsp|Sweet corn}. Top with the chicken and spoon the dressing over."
      ]
    ],
    "serve": "Swap the chicken for grilled shrimp, tuna or 3 boiled eggs for a change."
  },
  {
    "id": "r4",
    "name": "Chicken & Veg Stir Fry",
    "type": "nonveg",
    "meta": "Lunch or dinner · one pan · 20 min · serves 1 · about 420 kcal, 42 g protein",
    "ingredients": [
      [
        "Boneless Chicken Breast",
        "150 g, thin strips"
      ],
      [
        "Soy Sauce",
        "1 tbsp (low sodium)"
      ],
      [
        "Cornflour",
        "1 tsp"
      ],
      [
        "Black Pepper",
        "½ tsp"
      ],
      [
        "Oil",
        "2 tsp"
      ],
      [
        "Garlic",
        "4 cloves, sliced"
      ],
      [
        "Ginger",
        "1 inch, julienned"
      ],
      [
        "Bell Peppers",
        "1 cup, mixed colours, sliced"
      ],
      [
        "Broccoli",
        "1 cup florets"
      ],
      [
        "Carrot",
        "1 small, thin sticks"
      ],
      [
        "Onion",
        "½, petals"
      ],
      [
        "#",
        "Sauce"
      ],
      [
        "Soy Sauce",
        "1 tbsp"
      ],
      [
        "Vinegar",
        "1 tsp"
      ],
      [
        "Chilli Sauce",
        "1 tsp"
      ],
      [
        "Honey",
        "½ tsp"
      ],
      [
        "Water",
        "3 tbsp"
      ],
      [
        "Spring Onion",
        "2 tbsp, chopped"
      ]
    ],
    "steps": [
      [
        "Coat the Chicken",
        "Toss {150 g|Chicken} with {1 tbsp|Soy sauce}, {1 tsp|Cornflour} and {½ tsp|Black pepper}. Rest 10 minutes."
      ],
      [
        "Sear",
        "Heat {1 tsp|Oil} in a pan on high. Spread the chicken in one layer, sear 2 minutes, flip and cook 2–3 minutes until no pink is left. Lift out."
      ],
      [
        "Vegetables",
        "Add {1 tsp|Oil}, {4 cloves|Garlic} and {1 inch|Ginger}. After 30 seconds add {1 cup|Broccoli}, {1 small|Carrot}, {½|Onion} and {1 cup|Bell peppers}. Toss on high for 3 minutes, so they stay crunchy."
      ],
      [
        "Sauce & Finish",
        "Mix {1 tbsp|Soy sauce}, {1 tsp|Vinegar}, {1 tsp|Chilli sauce}, {½ tsp|Honey} and {3 tbsp|Water}. Return the chicken, pour in the sauce and toss 1 minute until glossy. Top with {2 tbsp|Spring onion}."
      ]
    ],
    "serve": "Have it as is, or over ½ cup cooked brown rice or noodles for a fuller meal."
  },
  {
    "id": "s1",
    "name": "Peanut Butter Banana Toast",
    "type": "veg",
    "meta": "Snack · no cooking · 5 min · serves 1 · about 230 kcal, 9 g protein",
    "ingredients": [
      [
        "Wholewheat Bread",
        "1 slice"
      ],
      [
        "Peanut Butter",
        "1 tbsp (16 g)"
      ],
      [
        "Banana",
        "½, sliced"
      ],
      [
        "Cinnamon",
        "A pinch"
      ],
      [
        "Chia Seeds",
        "½ tsp (optional)"
      ]
    ],
    "steps": [
      [
        "Toast",
        "Toast {1 slice|Bread} until golden and crisp."
      ],
      [
        "Spread",
        "Spread {1 tbsp|Peanut butter} while the toast is warm, so it softens and spreads thin."
      ],
      [
        "Top",
        "Lay {½|Banana} slices on top, dust with {a pinch|Cinnamon} and sprinkle {½ tsp|Chia seeds} if you like."
      ]
    ],
    "serve": "Natural peanut butter with no added sugar keeps it a clean snack."
  },
  {
  "id": "s2",
  "name": "Quick Chickpea Salad",
  "type": "veg",
  "meta": "Snack or light lunch · no cooking · 10 min · serves 1 · about 320 kcal, 13 g protein",
  "ingredients": [
    [
      "Chickpeas",
      "1 cup cooked or canned, drained (about 160 g)"
    ],
    [
      "Cucumber",
      "½, diced"
    ],
    [
      "Cherry Tomatoes",
      "6, halved"
    ],
    [
      "Red Onion",
      "2 tbsp, finely chopped"
    ],
    [
      "Olive Oil",
      "1 tsp"
    ],
    [
      "Lemon Juice",
      "1 tbsp"
    ],
    [
      "Salt & Pepper",
      "To taste"
    ],
    [
      "Parsley",
      "1 tbsp, chopped"
    ]
  ],
  "steps": [
    [
      "Rinse",
      "Rinse {1 cup|Chickpeas} under cold water and drain well."
    ],
    [
      "Combine",
      "Toss with {½|Cucumber}, {6|Cherry tomatoes} and {2 tbsp|Red onion}."
    ],
    [
      "Dress",
      "Whisk {1 tsp|Olive oil}, {1 tbsp|Lemon juice}, {salt & pepper|Seasoning}, pour over and top with {1 tbsp|Parsley}."
    ]
  ],
  "serve": "Keeps well in the fridge for a day, so it works as a packed lunch."
},
  {
    "id": "s3",
    "name": "Greek Yogurt Berry Cup",
    "type": "veg",
    "meta": "Snack · no cooking · 5 min · serves 1 · about 210 kcal, 16 g protein",
    "ingredients": [
      [
        "Greek Yogurt",
        "150 g, plain"
      ],
      [
        "Berries",
        "50 g"
      ],
      [
        "Almonds",
        "1 tbsp, chopped"
      ],
      [
        "Honey",
        "1 tsp"
      ],
      [
        "Vanilla",
        "A drop (optional)"
      ]
    ],
    "steps": [
      [
        "Base",
        "Stir {a drop|Vanilla} into {150 g|Greek yogurt} and spoon half into a cup or glass."
      ],
      [
        "Layer",
        "Add half of the {50 g|Berries}, then the rest of the yogurt and the rest of the berries."
      ],
      [
        "Finish",
        "Top with {1 tbsp|Almonds} and drizzle {1 tsp|Honey}."
      ]
    ],
    "serve": "Frozen berries work too; let them thaw for 5 minutes first."
  },
  {
  "id": "s4",
  "name": "Quick Greek Salad",
  "type": "veg",
  "meta": "Snack or side · no cooking · 10 min · serves 1 · about 250 kcal, 8 g protein",
  "ingredients": [
    [
      "Cucumber",
      "½, chunked"
    ],
    [
      "Tomato",
      "1 medium, chunked"
    ],
    [
      "Red Onion",
      "¼, thinly sliced"
    ],
    [
      "Bell Pepper",
      "¼, sliced"
    ],
    [
      "Feta Cheese",
      "30 g, cubed"
    ],
    [
      "Olives",
      "5"
    ],
    [
      "Olive Oil",
      "1 tsp"
    ],
    [
      "Oregano",
      "A pinch"
    ]
  ],
  "steps": [
    [
      "Chop",
      "Cut {½|Cucumber}, {1|Tomato}, {¼|Red onion} and {¼|Bell pepper} into bite-size pieces."
    ],
    [
      "Assemble",
      "Add {5|Olives} and top with {30 g|Feta}."
    ],
    [
      "Finish",
      "Drizzle {1 tsp|Olive oil} and sprinkle {a pinch|Oregano}. Eat right away."
    ]
  ],
  "serve": "Add a can of tuna or a boiled egg to make it a full meal."
}
];

// Quick snacks, shown as cards in Explore apps.
export const SNACK_IDS = ['r1', 's4', 's2', 's1', 's3'];
