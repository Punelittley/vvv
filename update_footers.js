const fs = require('fs');
const path = require('path');

const files = [
  'index.html','services.html','service-item.html','reviews.html',
  'register.html','profile.html','product.html','login.html',
  'contacts.html','cart.html','admin.html'
];

files.forEach(f => {
  const fp = path.join('public', f);
  let content = fs.readFileSync(fp, 'utf8');
  content = content.replace(
    '<div class="footer-grid" style="text-align: center; justify-items: center;">',
    '<div class="footer-grid">'
  );
  fs.writeFileSync(fp, content, 'utf8');
  console.log('Cleaned: ' + f);
});
