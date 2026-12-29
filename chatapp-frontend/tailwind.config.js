import scrollbar from 'tailwind-scrollbar';

export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    plugins: [scrollbar({ nocompatible: true })]
};
