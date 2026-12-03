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
    "name": "Muesli Protein Bowl",
    "type": "veg",
    "meta": "Dinner for fat loss · no cooking · 10 min soak · serves 1 · about 470 kcal, 36 g protein",
    "ingredients": [
      [
        "Whey Protein",
        "30 g"
      ],
      [
        "Dahi",
        "150 g"
      ],
      [
        "Water",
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
      ]
    ],
    "steps": [
      [
        "Whisk",
        "Whisk {30 g|Whey} into {150 g|Dahi} with {a splash|Water} until smooth."
      ],
      [
        "Add Muesli",
        "Stir in {35 g|Muesli} and {1 tbsp|Chia seeds}."
      ],
      [
        "Top & Soak",
        "Fold in {50 g|Berries} and {½|Banana}. Rest for 10 minutes, then eat."
      ]
    ],
    "serve": "The rest lets the chia and muesli soften."
  },
  {
    "id": "r3",
    "name": "Chicken Salad",
    "type": "nonveg",
    "meta": "Lunch or dinner · grilled chicken · 20 min · serves 1 · about 380 kcal, 40 g protein",
    "ingredients": [
      [
        "Boneless Chicken Breast",
        "150 g"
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
        "Oil",
        "1 tsp"
      ],
      [
        "Cucumber",
        "1, diced"
      ],
      [
        "Tomato",
        "1, diced"
      ],
      [
        "Onion",
        "½, sliced"
      ],
      [
        "Lettuce or Cabbage",
        "1 cup, shredded"
      ],
      [
        "#",
        "Dressing"
      ],
      [
        "Hung Curd",
        "3 tbsp"
      ],
      [
        "Lemon Juice",
        "1 tbsp"
      ],
      [
        "Mustard",
        "½ tsp"
      ],
      [
        "Chaat Masala",
        "½ tsp"
      ]
    ],
    "steps": [
      [
        "Season",
        "Rub {150 g|Chicken} with {¼ tsp|Salt}, {½ tsp|Black pepper} and {1 tsp|Oil}."
      ],
      [
        "Cook",
        "Cook in a hot pan for 5–6 minutes a side until no pink is left. Rest 3 minutes, then slice."
      ],
      [
        "Dressing",
        "Mix {3 tbsp|Hung curd}, {1 tbsp|Lemon juice}, {½ tsp|Mustard} and {½ tsp|Chaat masala}."
      ],
      [
        "Toss",
        "Toss {1|Cucumber}, {1|Tomato}, {½|Onion} and {1 cup|Lettuce} with the dressing. Top with the chicken."
      ]
    ],
    "serve": "Swap chicken for 3 boiled eggs or 100 g paneer for a change."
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
    "serve": "Have it as is, or over ½ cup cooked brown rice for a fuller meal."
  },
  {
    "id": "r5",
    "name": "Tofu Bhurji",
    "type": "veg",
    "meta": "Breakfast or dinner · one pan · 15 min · serves 1 · about 330 kcal, 24 g protein",
    "ingredients": [
      [
        "Firm Tofu",
        "200 g, pressed dry"
      ],
      [
        "Oil",
        "1 tsp"
      ],
      [
        "Cumin Seeds",
        "½ tsp"
      ],
      [
        "Onion",
        "1 small, chopped"
      ],
      [
        "Green Chilli",
        "1, chopped"
      ],
      [
        "Ginger-Garlic Paste",
        "1 tsp"
      ],
      [
        "Tomato",
        "1, chopped"
      ],
      [
        "Capsicum",
        "¼ cup, chopped"
      ],
      [
        "Turmeric",
        "¼ tsp"
      ],
      [
        "Kashmiri Chilli Powder",
        "½ tsp"
      ],
      [
        "Salt",
        "½ tsp"
      ],
      [
        "Black Pepper",
        "¼ tsp"
      ],
      [
        "Coriander",
        "2 tbsp, chopped"
      ],
      [
        "Lemon Juice",
        "1 tsp"
      ]
    ],
    "steps": [
      [
        "Crumble",
        "Press {200 g|Tofu} between kitchen towels for 5 minutes, then crumble it with your fingers."
      ],
      [
        "Base",
        "Heat {1 tsp|Oil}, add {½ tsp|Cumin seeds}. When they sizzle add {1 small|Onion} and {1|Green chilli}; cook 3 minutes until soft. Stir in {1 tsp|Ginger-garlic paste} for 30 seconds."
      ],
      [
        "Masala",
        "Add {1|Tomato}, {¼ cup|Capsicum}, {¼ tsp|Turmeric}, {½ tsp|Kashmiri chilli powder} and {½ tsp|Salt}. Cook 3 minutes until the tomato softens."
      ],
      [
        "Tofu",
        "Add the crumbled tofu and {¼ tsp|Black pepper}. Toss on medium for 3–4 minutes so it dries out a little. Finish with {2 tbsp|Coriander} and {1 tsp|Lemon juice}."
      ]
    ],
    "serve": "Great with 1 multigrain roti or wrapped in a lettuce leaf."
  }
];
