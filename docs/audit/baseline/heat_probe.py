from playwright.sync_api import sync_playwright
JS = "(() => { const u=__hd.u, N=120, W=122; let s=0; for (let j=1;j<=N;j++) for (let i=1;i<=N;i++) s+=u[j*W+i]; return {bc:__hd.bc, preset:__hd.preset, t:+__hd.t.toFixed(2), sum:+s.toFixed(3), avg:+(s/(N*N)).toFixed(5)}; })()"
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width":390,"height":844})
    pg.goto("http://localhost:18765/heat-diffusion/", wait_until="networkidle")
    pg.click("#hd-play")
    print("insulated start", pg.evaluate(JS))
    pg.select_option("#hd-bc", "fixed")
    print("fixed just set", pg.evaluate(JS))
    pg.click("#hd-play")
    pg.wait_for_timeout(3000)
    print("fixed after 3s", pg.evaluate(JS))
    b.close()
