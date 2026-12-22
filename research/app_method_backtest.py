"""Backtest of the site-learning rule in app/heat.js (learnSite), with weather stations standing in for
workplaces. Added after the 2026 test season had been seen. Usage: python app_method_backtest.py <derived folder>"""
src=open(__import__('os').path.join(__import__('os').path.dirname(__file__),'recheck_46_stations.py')).read(); exec(src.split("print(p.shape")[0]); exec('def hi'+src.split('def hi',1)[1].split("C={'o'")[0])
s0=p[(p.lead==2)&p.td.notna()]; ws,we=pd.Timestamp('2026-04-13'),pd.Timestamp('2026-06-30'); out=[]
for K in (1,2,3,4,6):
    q=s0[(s0.date>=ws)&(s0.date<=we)].copy(); w=s0[s0.date<pd.Timestamp('2026-03-01')+pd.Timedelta(days=7*K)]
    for t in('t','td'):
        r=w[t]-w['f_'+t]; m=r.groupby(w.station).mean().rename('m'); g=r.groupby([w.station,w.ist_hour]).agg(['sum','size']).join(m)
        off=(g.m+(g['sum']-g['size']*g.m)/(g['size']+2)).rename('off'); q=q.join(off,on=['station','ist_hour']).join(m,on='station')
        q['k_'+t]=q['f_'+t]+q.off.fillna(q.m).fillna(0); q=q.drop(columns=['off','m'])
    e=daily(q,{'o':('t','td'),'k':('k_t','k_td'),'m0':('f_t','f_td')}); o=e.oH>=41;f=e.kH>=41
    a=pd.DataFrame({'s':e.station,'k':(e.kH-e.oH).abs(),'m':(e.m0H-e.oH).abs()}).groupby('s').agg(['sum','size']); W=np.random.default_rng(1).multinomial(len(a),[1/len(a)]*len(a),1000); dd=(W@(a['m']['sum']-a['k']['sum']).values)/(W@a['k']['size'].values)
    bt=(a.k['sum']<a.m['sum']).sum()
    out.append(dict(K=K,mae=round(float((e.kH-e.oH).abs().mean()),3),cut_ci=[round(float(x),2) for x in np.percentile(dd,[2.5,97.5])],hit=round(float((o&f).sum()/o.sum()),3),fa=round(float((f&~o).sum()/f.sum()),3),better=int(bt),n=len(e)));print(out[-1])
json.dump(out,open('pool.json','w'))
