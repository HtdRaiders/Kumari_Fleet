from pathlib import Path
import base64
def read(s):return Path('public',s).read_text()
css=read('style.css')
for f,t in [('font.woff2','font/woff2'),('nepali.woff2','font/woff2'),('valley.svg','image/svg+xml'),('still.svg','image/svg+xml')]:
 css=css.replace('url('+f+')','url(data:'+t+';base64,'+base64.b64encode(Path('public',f).read_bytes()).decode()+')')
html=read('index.html')
html=html[:html.index('<link')]+'<style>'+css+'</style></head><body><main></main><dialog></dialog><output></output>'
for f in ['icons.js','model.js','preferences.js','exceljs.min.js','pdf-lib.min.js','management.js','app.js']:
 html+='<script>'+read(f).replace("location.protocol === 'file:'",'true').replace('location.protocol === "file:"','true').replace("location.protocol==='file:'",'true')+'\n</script>'
Path('Kumari-Fleet.html').write_text(html+'</body></html>')
