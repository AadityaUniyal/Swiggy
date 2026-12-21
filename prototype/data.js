// Demo data for the Campus Drops prototype.
// Restaurant names are fictional. Prices are illustrative.

const CAMPUS = {
  name: "Graphic Era Campus",
  dropPoints: [
    { id: "gateB", name: "Boys Hostel – Gate B", shelf: "Drop shelf B" },
    { id: "gateG", name: "Girls Hostel – Main Gate", shelf: "Drop shelf G" },
    { id: "lib", name: "Central Library Kiosk", shelf: "Drop shelf L" },
  ],
};

// The prototype runs on a fixed demo clock so the video walkthrough is repeatable.
const DEMO_NOW_MIN = 22 * 60 + 2; // 10:02 PM

const SLOTS = [
  { id: "s1", label: "8:30 PM", minute: 20 * 60 + 30, joined: 41 },
  { id: "s2", label: "10:30 PM", minute: 22 * 60 + 30, joined: 21 },
  { id: "s3", label: "12:30 AM", minute: 24 * 60 + 30, joined: 6 },
  { id: "s4", label: "2:00 AM", minute: 26 * 60, joined: 2 },
];

// Shared delivery fee falls as more students join the same slot.
const FEE_TIERS = [
  { min: 25, fee: 9 },
  { min: 10, fee: 15 },
  { min: 0, fee: 25 },
];
const REGULAR_FEE = 35;
const SLOT_CUTOFF_MIN = 20; // orders close 20 min before a drop

const RESTAURANTS = [
  {
    id: "r1", name: "Paratha Junction", cuisine: "North Indian", rating: 4.3, prepMin: 15,
    items: [
      { id: "i1", name: "Aloo Paratha + Curd", price: 89, veg: true, tags: ["filling", "cheap", "homely"] },
      { id: "i2", name: "Paneer Paratha Combo", price: 139, veg: true, tags: ["filling", "homely"] },
      { id: "i3", name: "Chole Kulche", price: 109, veg: true, tags: ["spicy", "filling"] },
    ],
  },
  {
    id: "r2", name: "Wok This Way", cuisine: "Chinese", rating: 4.1, prepMin: 18,
    items: [
      { id: "i4", name: "Chilli Garlic Noodles", price: 129, veg: true, tags: ["spicy"] },
      { id: "i5", name: "Chicken Manchurian Rice Bowl", price: 159, veg: false, tags: ["spicy", "filling"] },
      { id: "i6", name: "Veg Momos (8 pcs)", price: 79, veg: true, tags: ["cheap", "snack"] },
    ],
  },
  {
    id: "r3", name: "Biryani Bros", cuisine: "Biryani", rating: 4.4, prepMin: 20,
    items: [
      { id: "i7", name: "Chicken Dum Biryani (Half)", price: 149, veg: false, tags: ["spicy", "filling"] },
      { id: "i8", name: "Veg Biryani + Raita", price: 119, veg: true, tags: ["filling"] },
      { id: "i9", name: "Egg Biryani", price: 129, veg: false, tags: ["spicy", "filling"] },
    ],
  },
  {
    id: "r4", name: "Green Bowl Co.", cuisine: "Healthy", rating: 4.2, prepMin: 12,
    items: [
      { id: "i10", name: "Rajma Rice Protein Bowl", price: 129, veg: true, tags: ["healthy", "filling", "homely"] },
      { id: "i11", name: "Grilled Chicken Salad", price: 169, veg: false, tags: ["healthy"] },
      { id: "i12", name: "Fruit + Yogurt Cup", price: 69, veg: true, tags: ["healthy", "sweet", "cheap"] },
    ],
  },
  {
    id: "r5", name: "Midnight Maggi Point", cuisine: "Snacks", rating: 4.0, prepMin: 8,
    items: [
      { id: "i13", name: "Cheese Masala Maggi", price: 69, veg: true, tags: ["cheap", "snack", "spicy"] },
      { id: "i14", name: "Bun Omelette", price: 59, veg: false, tags: ["cheap", "snack"] },
      { id: "i15", name: "Cold Coffee", price: 79, veg: true, tags: ["sweet"] },
    ],
  },
  {
    id: "r6", name: "Sweet Tooth Studio", cuisine: "Desserts", rating: 4.5, prepMin: 10,
    items: [
      { id: "i16", name: "Choco Lava Cake", price: 89, veg: true, tags: ["sweet"] },
      { id: "i17", name: "Gulab Jamun (2 pcs)", price: 49, veg: true, tags: ["sweet", "cheap"] },
    ],
  },
];
