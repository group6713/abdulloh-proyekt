#!/bin/bash
# CORNICE DECOR STORE — Mac uchun ishga tushirish (ikki marta bosing)
cd "$(dirname "$0")"
echo ""
echo "  CORNICE DECOR STORE — ishga tushirilmoqda"
echo ""
if ! command -v node >/dev/null 2>&1; then
  echo "  [X] Node.js topilmadi. https://nodejs.org dan LTS versiyani o'rnating."
  open https://nodejs.org
  read -p "  Enter tugmasini bosing..."
  exit 1
fi
if ! node -e "const fs=require('fs');for(const d of ['server','client']){const p=require('./'+d+'/package.json');for(const k of Object.keys({...p.dependencies,...p.devDependencies}))fs.accessSync(d+'/node_modules/'+k+'/package.json')}" 2>/dev/null; then
  echo "  [1/2] Paketlar o'rnatilmoqda (birinchi marta bir necha daqiqa)..."
  npm run install:all || { read -p "  Xatolik. Enter..."; exit 1; }
fi
if [ ! -f "client/dist/index.html" ]; then
  echo "  [2/2] Sayt yig'ilmoqda..."
  npm run build --prefix client || { read -p "  Xatolik. Enter..."; exit 1; }
fi
echo ""
echo "  Tayyor bo'lgach brauzer o'zi ochiladi. Bu oynani yopmang."
echo ""
OPEN_BROWSER=1 npm start
