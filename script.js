
    'use strict';
    /* ============ 数据：各交易所当地常规交易时段 ============ */
    /* days: 0=周日 … 6=周六；sessions 为当地时间 [开市, 收市] */
    var MON_FRI = [1,2,3,4,5];
    var EXCHANGES = [
      { id:'b3',       name:'巴西证券交易所',     city:'圣保罗',     tz:'America/Sao_Paulo',    days:MON_FRI, sessions:[['10:00','17:00']] },
      { id:'chi',      name:'芝加哥证券交易所',   city:'芝加哥',     tz:'America/Chicago',      days:MON_FRI, sessions:[['09:30','16:00']] },
      { id:'tsx',      name:'多伦多证券交易所',   city:'多伦多',     tz:'America/Toronto',      days:MON_FRI, sessions:[['09:30','16:00']] },
      { id:'nyse',     name:'纳斯达克 · 纽交所',  city:'纽约',       tz:'America/New_York',     days:MON_FRI, sessions:[['09:30','16:00']] },
      { id:'nzx',      name:'新西兰证券交易所',   city:'惠灵顿',     tz:'Pacific/Auckland',     days:MON_FRI, sessions:[['10:00','17:00']] },
      { id:'asx',      name:'澳大利亚证券交易所', city:'悉尼',       tz:'Australia/Sydney',     days:MON_FRI, sessions:[['10:00','16:00']] },
      { id:'sgx',      name:'新加坡交易所',       city:'新加坡',     tz:'Asia/Singapore',       days:MON_FRI, sessions:[['09:00','17:00']] },
      { id:'hkex',     name:'香港证券交易所',     city:'香港',       tz:'Asia/Hong_Kong',       days:MON_FRI, sessions:[['09:30','12:00'],['13:00','16:00']] },
      { id:'tse',      name:'东京证券交易所',     city:'东京',       tz:'Asia/Tokyo',           days:MON_FRI, sessions:[['09:00','11:30'],['12:30','15:30']] },
      { id:'sse',      name:'上海证券交易所',     city:'上海',       tz:'Asia/Shanghai',        days:MON_FRI, sessions:[['09:30','11:30'],['13:00','15:00']] },
      { id:'dfm',      name:'迪拜金融市场',       city:'迪拜',       tz:'Asia/Dubai',           days:MON_FRI, sessions:[['10:00','15:00']] },
      { id:'tadawul',  name:'沙特证券交易所',     city:'利雅得',     tz:'Asia/Riyadh',          days:[0,1,2,3,4], sessions:[['10:00','15:00']] },
      { id:'nse',      name:'印度国家证券交易所', city:'孟买',       tz:'Asia/Kolkata',         days:MON_FRI, sessions:[['09:15','15:30']] },
      { id:'moex',     name:'莫斯科证券交易所',   city:'莫斯科',     tz:'Europe/Moscow',        days:MON_FRI, sessions:[['10:00','18:45']] },
      { id:'jse',      name:'约翰内斯堡证券交易所', city:'约翰内斯堡', tz:'Africa/Johannesburg', days:MON_FRI, sessions:[['09:00','17:00']] },
      { id:'xetra',    name:'法兰克福证券交易所', city:'法兰克福',   tz:'Europe/Berlin',        days:MON_FRI, sessions:[['09:00','17:30']] },
      { id:'lse',      name:'伦敦证券交易所',     city:'伦敦',       tz:'Europe/London',        days:MON_FRI, sessions:[['08:00','16:30']] },
      { id:'euronext', name:'泛欧证券交易所',     city:'巴黎',       tz:'Europe/Paris',         days:MON_FRI, sessions:[['09:00','17:30']] }
    ];
    var REF_NAMES = { 'Asia/Shanghai':'北京', 'Asia/Hong_Kong':'香港', 'Asia/Tokyo':'东京', 'Europe/London':'伦敦', 'America/New_York':'纽约', 'UTC':'UTC' };
    var WD_CN = ['周日','周一','周二','周三','周四','周五','周六'];
    var WD_EN = { Sun:0, Mon:1, Tue:2, Wed:3, Thu:4, Fri:5, Sat:6 };

    var state = { selected:'sse', refTz:'Asia/Shanghai', wheelSig:'', listStamp:0 };

    /* ============ 时区换算工具（基于 Intl，自动处理夏令时） ============ */
    var fmtCache = {};
    function dtf(tz){
      if(!fmtCache[tz]){
        fmtCache[tz] = new Intl.DateTimeFormat('en-US', {
          timeZone: tz, year:'numeric', month:'2-digit', day:'2-digit',
          weekday:'short', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
        });
      }
      return fmtCache[tz];
    }
    /* 某时刻在指定时区的年月日时分秒 */
    function partsInTz(tz, date){
      var o = {};
      dtf(tz).formatToParts(date).forEach(function(p){ o[p.type] = p.value; });
      return {
        y:+o.year, m:+o.month, d:+o.day, wd:WD_EN[o.weekday],
        H:(+o.hour)%24, M:+o.minute, S:+o.second
      };
    }
    /* 指定时区相对 UTC 的偏移（毫秒） */
    function tzOffsetMs(tz, date){
      var p = partsInTz(tz, date);
      var asUtc = Date.UTC(p.y, p.m-1, p.d, p.H, p.M, p.S);
      return asUtc - Math.floor(date.getTime()/1000)*1000;
    }
    /* 把某时区的墙上时间换算成 UTC 时刻 */
    function localToUtc(tz, y, m, d, H, M){
      var utc = Date.UTC(y, m-1, d, H, M);
      for(var i=0;i<3;i++){
        var nu = Date.UTC(y, m-1, d, H, M) - tzOffsetMs(tz, new Date(utc));
        if(nu === utc) break;
        utc = nu;
      }
      return new Date(utc);
    }
    function pad(n){ return (n<10?'0':'')+n; }
    function fmtDateTimeInTz(tz, date){
      var p = partsInTz(tz, date);
      return p.y+'-'+pad(p.m)+'-'+pad(p.d)+' '+pad(p.H)+':'+pad(p.M)+':'+pad(p.S);
    }
    function fmtTimeInTz(tz, date){
      var p = partsInTz(tz, date);
      return pad(p.H)+':'+pad(p.M);
    }
    function fmtDur(ms){
      var min = Math.max(0, Math.round(ms/60000));
      if(min < 60) return min + ' 分钟';
      var h = Math.floor(min/60), m = min%60;
      if(h < 24) return h + ' 小时' + (m ? ' ' + m + ' 分' : '');
      var dd = Math.floor(h/24);
      return dd + ' 天 ' + (h%24) + ' 小时';
    }

    /* ============ 交易时段计算 ============ */
    /* 生成交易所当地日期附近若干天的时段（UTC 时刻） */
    function sessionsUtc(ex, around, backDays, fwdDays){
      var p = partsInTz(ex.tz, around);
      var out = [];
      for(var off=-backDays; off<=fwdDays; off++){
        var base = new Date(Date.UTC(p.y, p.m-1, p.d+off));
        if(ex.days.indexOf(base.getUTCDay()) === -1) continue;
        var y = base.getUTCFullYear(), m = base.getUTCMonth()+1, d = base.getUTCDate();
        ex.sessions.forEach(function(s){
          var o = s[0].split(':'), c = s[1].split(':');
          out.push({
            open:  localToUtc(ex.tz, y, m, d, +o[0], +o[1]),
            close: localToUtc(ex.tz, y, m, d, +c[0], +c[1])
          });
        });
      }
      out.sort(function(a,b){ return a.open - b.open; });
      return out;
    }
    /* 当前开/休市状态与下一次开/收市 */
    function statusOf(ex, now){
      var ss = sessionsUtc(ex, now, 1, 9);
      for(var i=0;i<ss.length;i++){
        if(now >= ss[i].open && now < ss[i].close) return { open:true, until:ss[i].close };
      }
      for(var j=0;j<ss.length;j++){
        if(ss[j].open > now) return { open:false, nextOpen:ss[j].open };
      }
      return { open:false, nextOpen:null };
    }
    /* 参考时区当天 0 点的 UTC 时刻 */
    function refDayStart(refTz, now){
      var p = partsInTz(refTz, now);
      return localToUtc(refTz, p.y, p.m, p.d, 0, 0);
    }
    /* 交易所时段投影到参考时区当天 0–24 小时的片段 */
    function piecesFor(ex, now, refTz){
      var start = refDayStart(refTz, now).getTime();
      return sessionsUtc(ex, now, 2, 2).map(function(s){
        return { a:(s.open.getTime()-start)/36e5, b:(s.close.getTime()-start)/36e5, open:s.open, close:s.close };
      }).map(function(p){
        return { a:Math.max(0,p.a), b:Math.min(24,p.b), open:p.open, close:p.close };
      }).filter(function(p){ return p.b - p.a > 0.02; });
    }
    function fracToHM(f){
      var H = Math.floor(f), M = Math.round((f-H)*60);
      if(M === 60){ H++; M = 0; }
      if(H >= 24) return '24:00';
      return pad(H) + ':' + pad(M);
    }

    /* ============ SVG 圆盘 ============ */
    var CX = 400, CY = 400;
    var R_BAND = 385, BAND_W = 31;          /* 外圈黑环 */
    var R_OUT = 366, R_IN = 128;            /* 时段环区域 */
    var N = EXCHANGES.length;
    var STEP = (R_OUT - R_IN) / N, BAND = STEP - 1.6;

    function polar(r, hour){
      var a = hour/24 * Math.PI * 2;
      return [CX + r*Math.sin(a), CY - r*Math.cos(a)];
    }
    function arcPath(rO, rI, h0, h1){
      var p0 = polar(rO,h0), p1 = polar(rO,h1), p2 = polar(rI,h1), p3 = polar(rI,h0);
      var large = (h1-h0) > 12 ? 1 : 0;
      return 'M'+p0[0].toFixed(1)+' '+p0[1].toFixed(1)+
             ' A'+rO+' '+rO+' 0 '+large+' 1 '+p1[0].toFixed(1)+' '+p1[1].toFixed(1)+
             ' L'+p2[0].toFixed(1)+' '+p2[1].toFixed(1)+
             ' A'+rI+' '+rI+' 0 '+large+' 0 '+p3[0].toFixed(1)+' '+p3[1].toFixed(1)+' Z';
    }
    function arcLinePath(r, h0, h1){
      var p0 = polar(r,h0), p1 = polar(r,h1);
      var large = (h1-h0) > 12 ? 1 : 0;
      return 'M'+p0[0].toFixed(1)+' '+p0[1].toFixed(1)+' A'+r+' '+r+' 0 '+large+' 1 '+p1[0].toFixed(1)+' '+p1[1].toFixed(1);
    }
    function ringRadii(i){ /* i=0 为最外环 */
      var rO = R_OUT - i*STEP;
      return { rO:rO, rI:rO-BAND, rM:rO-BAND/2 };
    }

    var svg = document.getElementById('wheel');
    var SVGNS = 'http://www.w3.org/2000/svg';
    function el(tag, attrs, parent){
      var e = document.createElementNS(SVGNS, tag);
      for(var k in attrs) e.setAttribute(k, attrs[k]);
      if(parent) parent.appendChild(e);
      return e;
    }

    var handsG = null, hourHand = null, minHand = null, secHand = null, nowDot = null;

    function buildWheel(now){
      var refTz = state.refTz;
      while(svg.firstChild) svg.removeChild(svg.firstChild);
      var defs = el('defs', {}, svg);

      /* 底盘与放射网格线 */
      el('circle', { cx:CX, cy:CY, r:R_OUT+2, fill:'var(--center)' }, svg);
      for(var h=0; h<24; h++){
        var a = polar(R_IN-4, h), b = polar(R_OUT, h);
        el('line', { x1:a[0], y1:a[1], x2:b[0], y2:b[1], stroke:'var(--grid)', 'stroke-width':1 }, svg);
      }
      el('circle', { cx:CX, cy:CY, r:R_IN-4, fill:'none', stroke:'var(--grid)', 'stroke-width':1 }, svg);

      /* 各交易所时段环 */
      EXCHANGES.forEach(function(ex, i){
        var rr = ringRadii(i);
        var st = statusOf(ex, now);
        var fill = st.open ? 'var(--orange)' : 'var(--closed)';
        var pieces = piecesFor(ex, now, refTz);
        var g = el('g', { 'class':'arc', 'data-id':ex.id }, svg);
        var title = el('title', {}, g);
        title.textContent = ex.name + '（' + ex.city + '）' + (st.open ? ' · 开市中' : ' · 休市');
        pieces.forEach(function(p){
          var path = el('path', { d:arcPath(rr.rO, rr.rI, p.a, p.b), fill:fill }, g);
          if(ex.id === state.selected){
            path.setAttribute('stroke', 'var(--ink)');
            path.setAttribute('stroke-width', '1.4');
          }
        });
        /* 沿最长片段写交易所名称 */
        var longest = null;
        pieces.forEach(function(p){ if(!longest || (p.b-p.a) > (longest.b-longest.a)) longest = p; });
        if(longest && (longest.b - longest.a) > 1.1){
          var pid = 'tp-' + ex.id;
          el('path', { id:pid, d:arcLinePath(rr.rM, longest.a + 0.06, longest.b - 0.02), fill:'none' }, defs);
          var t = el('text', { 'font-size':10.5, fill:'#2e2c2a', opacity:0.88,
                               'font-weight': ex.id===state.selected ? '700':'400' }, g);
          var tp = el('textPath', { href:'#'+pid, startOffset:4 }, t);
          tp.textContent = ex.name;
        }
        g.addEventListener('click', function(){ selectExchange(ex.id, true); });
      });

      /* 外圈黑环与小时数字 */
      el('circle', { cx:CX, cy:CY, r:R_BAND, fill:'none', stroke:'var(--band)', 'stroke-width':BAND_W }, svg);
      for(var hh=0; hh<24; hh++){
        var label = hh === 0 ? '24' : pad(hh);
        var pt = polar(R_BAND, hh);
        var t2 = el('text', {
          x:pt[0], y:pt[1], 'text-anchor':'middle', 'dominant-baseline':'central',
          fill:'#ffffff', 'font-size':18, 'font-weight':600,
          transform:'rotate(' + (hh*15) + ' ' + pt[0] + ' ' + pt[1] + ')'
        }, svg);
        t2.textContent = label;
      }

      /* 当前时刻在 24 小时盘上的标记点 */
      nowDot = el('circle', { r:7.5, fill:'var(--orange)', stroke:'#fff', 'stroke-width':2.5 }, svg);

      /* 中央时针 / 分针 / 秒针（参考时区） */
      handsG = el('g', {}, svg);
      function hand(len, wHead, wTail, tail, color, opacity){
        var p = el('path', {
          d:'M'+(CX-wHead)+' '+CY+' L'+CX+' '+(CY-len)+' L'+(CX+wHead)+' '+CY+' L'+CX+' '+(CY+tail)+' Z',
          fill:color, opacity:opacity
        }, handsG);
        return p;
      }
      hourHand = hand(84, 8, 8, 20, '#26262a', 1);
      minHand  = hand(118, 5.5, 5.5, 24, '#55555c', 1);
      secHand  = hand(122, 1.6, 1.6, 26, '#f96a2c', 1);
      el('circle', { cx:CX, cy:CY, r:9, fill:'#26262a' }, handsG);
      el('circle', { cx:CX, cy:CY, r:3.4, fill:'#f96a2c' }, handsG);
      updateHands(now);
    }

    function updateHands(now){
      if(!handsG) return;
      var p = partsInTz(state.refTz, now);
      var ms = now.getMilliseconds();
      var secA = ((p.S + ms/1000) / 60) * 360;
      var minA = ((p.M + p.S/60) / 60) * 360;
      var hourA = (((p.H % 12) + p.M/60) / 12) * 360;
      hourHand.setAttribute('transform', 'rotate(' + hourA + ' ' + CX + ' ' + CY + ')');
      minHand.setAttribute('transform', 'rotate(' + minA + ' ' + CX + ' ' + CY + ')');
      secHand.setAttribute('transform', 'rotate(' + secA + ' ' + CX + ' ' + CY + ')');
      var frac = (p.H + p.M/60 + p.S/3600);
      var pt = polar(R_OUT + 1, frac);
      nowDot.setAttribute('cx', pt[0]); nowDot.setAttribute('cy', pt[1]);
    }

    /* ============ 顶部状态卡 ============ */
    var exSelect = document.getElementById('exSelect');
    EXCHANGES.forEach(function(ex){
      var o = document.createElement('option');
      o.value = ex.id; o.textContent = ex.name;
      exSelect.appendChild(o);
    });
    exSelect.value = state.selected;
    exSelect.addEventListener('change', function(){ selectExchange(exSelect.value, false); });
    document.getElementById('refTz').addEventListener('change', function(){
      state.refTz = this.value;
      state.wheelSig = '';
      tick(true);
    });

    function selectExchange(id, scroll){
      state.selected = id;
      exSelect.value = id;
      state.wheelSig = '';
      tick(true);
      if(scroll){
        document.querySelector('.card').scrollIntoView({ behavior:'smooth', block:'start' });
      }
    }

    function renderStatus(now){
      var ex = EXCHANGES.filter(function(e){ return e.id === state.selected; })[0];
      var refTz = state.refTz, refName = REF_NAMES[refTz];
      var st = statusOf(ex, now);
      var pill = document.getElementById('statusPill');
      pill.classList.toggle('open', st.open);
      document.getElementById('pillText').textContent = st.open ? '开市' : '休市';

      var line, sub;
      if(st.open){
        line = '开市，' + fmtDateTimeInTz(refTz, st.until) + ' 收市';
        sub = '距收市还有 ' + fmtDur(st.until - now) + ' · 当前为' + refName + '时间';
      } else if(st.nextOpen){
        line = '休市，' + fmtDateTimeInTz(refTz, st.nextOpen) + ' 开市';
        sub = '距开市还有 ' + fmtDur(st.nextOpen - now) + ' · 当前为' + refName + '时间';
      } else {
        line = '休市'; sub = '';
      }
      document.getElementById('statusLine').textContent = line;
      document.getElementById('statusSub').textContent = sub;

      /* 本地时间与时段说明 */
      var localSessions = ex.sessions.map(function(s){ return s[0] + '–' + s[1]; }).join(' · ');
      document.getElementById('selMeta').textContent =
        ex.city + '当地 ' + fmtTimeInTz(ex.tz, now) + ' · 交易时段（当地）' + localSessions;

      /* 顶部时钟 */
      var rp = partsInTz(refTz, now);
      document.getElementById('bigClock').textContent = pad(rp.H) + ':' + pad(rp.M) + ':' + pad(rp.S);
      document.getElementById('bigDate').textContent =
        rp.y + '年' + rp.m + '月' + rp.d + '日 ' + WD_CN[rp.wd] + ' · ' + refName;
      document.getElementById('tzNow').textContent = '';
      document.getElementById('wdLabel').textContent = WD_CN[rp.wd];
      document.getElementById('lhHours').textContent = refName + '时段';

      /* 当日时段条 */
      var bar = document.getElementById('daybar');
      bar.querySelectorAll('.seg,.cursor').forEach(function(n){ n.remove(); });
      var nowFrac = rp.H + rp.M/60 + rp.S/3600;
      piecesFor(ex, now, refTz).forEach(function(p){
        var seg = document.createElement('div');
        seg.className = 'seg' + (p.b <= nowFrac ? ' past' : '');
        seg.style.left = (p.a/24*100) + '%';
        seg.style.width = ((p.b-p.a)/24*100) + '%';
        bar.appendChild(seg);
      });
      var cur = document.createElement('div');
      cur.className = 'cursor';
      cur.style.left = (nowFrac/24*100) + '%';
      bar.appendChild(cur);
    }

    /* ============ 底部列表与开市概览 ============ */
    function renderList(now){
      var refTz = state.refTz;
      var list = document.getElementById('exList');
      list.innerHTML = '';
      var openNames = [];
      EXCHANGES.forEach(function(ex){
        var st = statusOf(ex, now);
        if(st.open) openNames.push(ex.name);
        var pieces = piecesFor(ex, now, refTz);
        var hoursTxt = pieces.length
          ? pieces.map(function(p){ return fracToHM(p.a) + '–' + fracToHM(p.b); }).join('<br>')
          : '今日休市';
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'row' + (st.open ? ' open' : '') + (ex.id === state.selected ? ' selected' : '');
        var statusHtml = st.open
          ? '<span class="st-open">开市中</span><small>距收市 ' + fmtDur(st.until - now) + '</small>'
          : '<span class="st-closed">休市</span>' + (st.nextOpen ? '<small>距开市 ' + fmtDur(st.nextOpen - now) + '</small>' : '');
        btn.innerHTML =
          '<span class="dot"></span>' +
          '<span class="r-main"><b>' + ex.name + '</b><i>' + ex.city + ' · 当地 ' + fmtTimeInTz(ex.tz, now) + '</i></span>' +
          '<span class="r-hours">' + hoursTxt + '</span>' +
          '<span class="r-status">' + statusHtml + '</span>';
        btn.addEventListener('click', function(){ selectExchange(ex.id, true); });
        list.appendChild(btn);
      });
      var on = document.getElementById('openNow');
      if(openNames.length){
        on.innerHTML = '现在开市中（' + openNames.length + '）：<b>' + openNames.join(' · ') + '</b>';
      } else {
        on.innerHTML = '<span class="none">当前没有交易所处于开市时段</span>';
      }
    }

    /* ============ 主循环 ============ */
    function tick(force){
      var now = new Date();
      renderStatus(now);
      updateHands(now);
      /* 开/休市状态组合变化时才重绘圆盘，避免每秒重排文字 */
      var sig = state.refTz + '|' + state.selected + '|' +
        EXCHANGES.map(function(ex){ return statusOf(ex, now).open ? '1' : '0'; }).join('') +
        '|' + partsInTz(state.refTz, now).d;
      if(force || sig !== state.wheelSig){
        state.wheelSig = sig;
        buildWheel(now);
      }
      if(force || now.getTime() - state.listStamp > 30000){
        state.listStamp = now.getTime();
        renderList(now);
      }
    }
    tick(true);
    setInterval(function(){ tick(false); }, 1000);