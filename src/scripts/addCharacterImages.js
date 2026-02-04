/**
 * Script to add character images to hunters and monsters
 */

const fs = require('fs');
const path = require('path');

// Character images provided by user
const characterImages = [
    { name: "Sung Jin-Woo", image: "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo" },
    { name: "Cha Hae-In", image: "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo" },
    { name: "Choi Jong-In", image: "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo" },
    { name: "Thomas Andre", image: "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo" },
    { name: "Baek Yoon-Ho", image: "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo" },
    { name: "Min Byung-Gu", image: "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo" },
    { name: "Lim Tae-Gyu", image: "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo" },
    { name: "Goto Ryuji", image: "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo" },
    { name: "Hwang Dong-Soo", image: "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo" },
    { name: "Yoo Jin-Ho", image: "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo" }
];

// Update hunters.json
const huntersPath = path.join(__dirname, '../data/hunters.json');
const hunters = JSON.parse(fs.readFileSync(huntersPath, 'utf-8'));

let imageIndex = 0;
hunters.forEach(hunter => {
    // Check if hunter name matches any character
    const matchedChar = characterImages.find(c => hunter.name === c.name);

    if (matchedChar) {
        hunter.imageUrl = matchedChar.image;
    } else {
        // Assign images in rotation for testing
        hunter.imageUrl = characterImages[imageIndex % characterImages.length].image;
        imageIndex++;
    }
});

fs.writeFileSync(huntersPath, JSON.stringify(hunters, null, 2));
console.log(`✅ Updated ${hunters.length} hunters with images`);

// Update monsters.json (for testing)
const monstersPath = path.join(__dirname, '../data/monsters.json');
const monsters = JSON.parse(fs.readFileSync(monstersPath, 'utf-8'));

imageIndex = 0;
monsters.forEach(monster => {
    // Assign images in rotation for testing
    monster.imageUrl = characterImages[imageIndex % characterImages.length].image;
    imageIndex++;
});

fs.writeFileSync(monstersPath, JSON.stringify(monsters, null, 2));
console.log(`✅ Updated ${monsters.length} monsters with images (for testing)`);

console.log('✅ Image update complete!');
