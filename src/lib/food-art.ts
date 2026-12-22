// Picks a 3D illustration (public/food, Fluent Emoji, MIT) for a dish by its name.
const RULES: [RegExp, string][] = [
  [/thali/i, "bento_box"],
  [/momo|dumpling/i, "dumpling"],
  [/maggi|noodle/i, "steaming_bowl"],
  [/pizza/i, "pizza"],
  [/burger|fries/i, "hamburger"],
  [/biryani|khichdi|pulao/i, "pot_of_food"],
  [/chicken(?!.*curry)|grilled/i, "poultry_leg"],
  [/salad|soya|sprout/i, "green_salad"],
  [/bhurji|paneer/i, "shallow_pan_of_food"],
  [/dal|rajma|chole|curry|kadhi/i, "curry_rice"],
  [/kulch|paratha|roti|naan|chapati|puri/i, "flatbread"],
  [/banana|apple|fruit/i, "banana"],
  [/milk|curd|dahi|raita|oats/i, "glass_of_milk"],
  [/egg/i, "egg"],
  [/makhana|peanut|snack/i, "peanuts"],
  [/chai|coffee|tea/i, "hot_beverage"],
  [/poha|idli|upma|bowl/i, "bowl_with_spoon"],
  [/rice|sabzi|sabji|aloo|gobhi|gobi|bhindi|palak|matar|mess|veg/i, "curry_rice"],
];

export function dishArt(name: string) {
  const hit = RULES.find(([re]) => re.test(name));
  return `/food/${hit ? hit[1] : "takeout_box"}.png`;
}

export const ART = {
  mess: "/food/curry_rice.png",
  camera: "/food/camera_with_flash.png",
  fire: "/food/fire.png",
  money: "/food/money_bag.png",
  party: "/food/party_popper.png",
  delivery: "/food/takeout_box.png",
  thali: "/food/bento_box.png",
  salad: "/food/green_salad.png",
};
