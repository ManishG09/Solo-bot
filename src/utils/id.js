let lastMs = 0;
let counter = 0;

const generateInstanceId = () => {
    const now = Date.now();
    if (now === lastMs) {
        counter = (counter + 1) % 1000;
    } else {
        lastMs = now;
        counter = 0;
    }

    return (now * 1000) + counter; // Safe integer range
};

module.exports = {
    generateInstanceId
};
