'use strict';

const https = require('https');
const fs = require('fs');
const path = require('path');

const CATEGORIES = [
  { key: 'tech', label: '科技' },
  { key: 'finance', label: '财经' },
  { key: 'sports', label: '体育' },
  { key: 'entertainment', label: '娱乐' },
  { key: 'international', label: '国际' },
  { key: 'society', label: '社会' },
  { key: 'game', label: '游戏' },
  { key: 'auto', label: '汽车' }
];

const SOURCES = [
  '新华社', '人民日报', '央视新闻', '科技日报', '经济日报',
  '证券时报', '中国新闻网', '环球时报', '人民网', '中国青年报',
  'IT之家', '36氪', '虎嗅', '爱范儿', '华尔街见闻',
  '体坛周报', 'ESPN中文网', '腾讯体育', '电影资讯网', '网易娱乐',
  '游戏葡萄', '游民星空', '1905电影网', '汽车之家', '易车网',
  '太平洋汽车', '中国教育报', '金融时报', '上海证券报', '科技博客'
];

const TITLE_TEMPLATES = {
  tech: [
    '{company}发布全球首款{product} 性能领先国际竞品{percent}%',
    '中国成功实施{mission} 创造世界新纪录',
    '{company}宣布重大技术突破：{tech}量产落地',
    '全球互联网企业百强榜发布 {company}首登榜首',
    'GPT-{ver}正式发布：{feature}全面升级，推理速度提升{percent}%',
    '{company}发布{chip}芯片 采用{nm}nm工艺算力达{num} TFLOPS',
    '苹果发布{product} 售价降低{percent}% 性能大幅提升',
    'OpenAI与{company}宣布推出AGI联合研发计划 投资超{num}亿美元'
  ],
  finance: [
    '沪指突破{point}点创{year}新高 北向资金单日净买入超{num}亿',
    '央行宣布降准{point}个百分点 释放长期资金约{num}万亿元',
    '美联储降息{bps}个基点 全球央行货币政策转向宽松',
    '人民币国际化再提速 全球支付占比突破{percent}%',
    '沪深300{product}正式上市 衍生品市场再添新军',
    '{company}Q{q}财报超预期 净利润同比增长{percent}%',
    '多国央行增持黄金储备 金价突破{num}美元创历史新高',
    'IPO市场回暖 本周{num}只新股申购募资超{num}亿'
  ],
  sports: [
    '{team}完成{league}{n}连冠伟业 创{country}顶级联赛历史',
    '巴黎奥运会：{country}代表团斩获金牌榜第{rank} {num}金创历史最佳',
    '{player}宣布参加{year}{tournament} 目标卫冕冠军',
    'NBA官宣{year}-{y2}赛季工资帽上调至{num}亿美元 创新高',
    '{player}正式加盟{team} 签约{year}年总价值{num}亿美元',
    '欧冠决赛：{team}加时逆转{team} 队史第{n}次捧杯',
    '中超联赛：{team}提前{round}轮夺冠 终结{team}{n}连霸',
    '网球大满贯：{player}击败{player} 夺个人第{n}座大满贯'
  ],
  entertainment: [
    '《{movie}》定档{year}年春节 {actor}再度联袂出演',
    '{singer}新专辑《{album}》全球上线 预售销量破{num}万张',
    '迪士尼官宣《{movie}3》定档{year}年 原班配音阵容回归',
    '{year}年暑期档总票房突破{num}亿创历史新高 《{movie}》领跑',
    '《{drama}》热播 收视率破{percent}%创{year}年剧集新高',
    '{movie}斩获{award}最佳影片 第{n}次中国电影获此殊荣',
    '{celebrity}婚礼今日举办 半个娱乐圈到场祝贺',
    '《{movie}》全球票房突破{num}亿美元 登顶影史票房榜'
  ],
  international: [
    '联合国{conference}达成历史性协议 {n}国承诺{year}年实现{goal}',
    '欧盟正式通过{act}法案 全球首部综合性{topic}法规落地实施',
    '{country}遭遇超强{disaster}袭击 {n}十万人紧急疏散',
    '国际奥委会宣布{city}获得{year}年{event}举办权',
    '东盟峰会通过重要声明：{n}国签署区域{topic}合作协议',
    'WTO部长级会议达成共识：全球{topic}规则迎来重大更新',
    'WHO发布全球{topic}报告：{year}年{country}取得显著进展',
    'G20峰会闭幕：各国就{topic}问题达成广泛共识'
  ],
  society: [
    '全国{transport}暑运客流创新高 累计发送旅客突破{num}亿人次',
    '多部门联合发文全面推进城市一刻钟便民{service}建设',
    '教育部发布{topic}新政策 中小学将开设{subject}必修课',
    '全国首趟人工智能{transport}列车正式投入运营',
    '2026年全国{topic}报告发布：{n}项指标全面达标',
    '国家医保局官宣：{num}种新药纳入医保目录 平均降价{percent}%',
    '人口普查数据公布：全国总人口{num}亿 城镇化率达{percent}%',
    '全国{num}多地启动新基建项目 总投资超{num}万亿元'
  ],
  game: [
    '《{game}》全球销量突破{num}万份 国产3A大作创造历史',
    '《{game}》销量破{num}万 创娱乐产业首周销售纪录',
    'Steam中国版正式上线 国区游戏定价平均低{percent}%',
    '《{game}》正式发售 Media均分{score}分获年度最佳',
    '{company}发布会：{game}{n}公布 预计{year}年上线',
    '电竞赛事：{team}夺得{tournament}世界冠军 斩获{num}万美元奖金',
    '腾讯入股{company} 斥资{num}亿美元获得{percent}%股份',
    '索尼PS{next}正式公布 性能较上代提升{percent}%支持8K/120帧'
  ],
  auto: [
    '{company}发布第{n}代DM混动系统 综合续航突破{num}公里',
    '特斯拉{model}正式发布 起售价{num}万元续航{num}km',
    '{company}发布{model} 纽北最速量产电动车 售价{num}.99万',
    '比亚迪{model}累计销量突破{num}万辆 成为全球销冠',
    '蔚来发布{model} 搭载150kWh半固态电池续航超{num}km',
    '理想{model}正式上市 增程/纯电双动力 售价{num}-{num}万',
    '华为与{company}合作推出智选{model} 全系搭载鸿蒙{ver}座舱',
    '小鹏X{next}发布 城市NGP全国开放 续航超{num}公里'
  ]
};

const SUMMARY_TEMPLATES = [
  '近日，{topic}正式发布相关信息，引发社会各界广泛关注。据了解，本次{topic}将为相关行业带来深远影响，业内人士普遍持乐观态度。',
  '最新数据显示，{topic}取得显著进展，多项指标创下历史新高。专家分析认为，这一趋势将在未来一段时间内持续向好，为高质量发展注入强劲动力。',
  '备受瞩目的{topic}于今日正式落地实施。该举措旨在进一步优化相关领域发展环境，推动产业转型升级，更好地满足人民群众美好生活需要。',
  '国际社会高度关注的{topic}取得重大突破。多国代表表示，此次成果体现了各方合作共赢的决心，将为全球治理体系改革贡献积极力量。',
  '记者从有关部门获悉，{topic}工作已全面启动。相关负责人表示，将以高标准、严要求推进各项任务落实，确保按期完成既定目标。'
];

const CONTENT_TEMPLATES = [
  '近日，{topic}相关消息正式对外公布，立刻引发了社会各界的高度关注和热烈讨论。\n\n据官方发布的详细信息显示，本次{topic}涉及多个重要方面，整体方案经过充分调研论证，广泛征求了各方意见。\n\n业内专家在接受采访时表示，{topic}的推出具有重要的战略意义，不仅能够直接带动相关产业发展，还将对整体经济社会发展产生深远的积极影响。\n\n数据显示，近年来，相关领域发展势头良好，年均增长率保持在较高水平。本次{topic}的落地实施，将进一步释放市场潜力，激发各类市场主体活力。\n\n值得一提的是，本次{topic}还特别注重民生导向，多项具体措施直指人民群众最关心最直接最现实的利益问题，将切实提升群众的获得感、幸福感、安全感。\n\n下一步，相关部门将按照既定部署，细化工作方案，压实工作责任，确保{topic}的各项举措落到实处、见到实效。同时，也将及时总结经验做法，持续优化完善相关政策措施。',
  '今日，{topic}新闻发布会在首都隆重举行。有关部门负责同志出席发布会，介绍{topic}的有关情况，并回答记者提问。\n\n发布会上首先通报了{topic}的整体情况。据介绍，在各方面的共同努力下，{topic}的前期准备工作已经全部完成，各项条件已经具备。\n\n记者了解到，{topic}具有以下几个突出特点：一是坚持目标导向，紧紧围绕核心目标谋划推进各项工作；二是坚持问题导向，针对存在的突出问题精准施策；三是坚持结果导向，以实际成效检验工作成果。\n\n在回答媒体关于如何确保{topic}顺利推进的问题时，相关负责人表示，将建立健全工作机制，强化协调配合，加强督促检查，形成工作合力。同时，将做好宣传解读和舆论引导，为{topic}营造良好的社会氛围。\n\n发布会最后，相关负责人强调，{topic}意义重大、使命光荣。各相关单位要以高度的政治责任感和历史使命感，全力以赴做好各项工作，确保{topic}取得圆满成功。'
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const result = arr.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function fillTemplate(template, variables) {
  return template.replace(/\{(\w+)\}/g, function (_, key) {
    if (variables[key] !== undefined) return String(variables[key]);
    const numMatch = key.match(/^(\w+)(\d+)?$/);
    if (numMatch && variables[numMatch[1]] !== undefined) return variables[numMatch[1]];
    return `{${key}}`;
  });
}

function randomDateWithinDays(days) {
  const now = Date.now();
  const past = now - Math.random() * days * 24 * 60 * 60 * 1000;
  return new Date(past).toISOString();
}

function generateMockData(count) {
  const news = [];
  const usedTitles = new Set();

  for (let i = 0; i < count; i++) {
    const cat = pick(CATEGORIES);
    const titles = TITLE_TEMPLATES[cat.key];

    let title;
    let attempts = 0;
    do {
      const tpl = pick(titles);
      const vars = buildVarsForCategory(cat.key);
      title = fillTemplate(tpl, vars);
      attempts++;
    } while (usedTitles.has(title) && attempts < 10);

    usedTitles.add(title);

    const vars = {
      topic: title.substring(0, Math.min(title.length, 20)).replace(/[《》]/g, ''),
      ...buildVarsForCategory(cat.key)
    };

    const summary = fillTemplate(pick(SUMMARY_TEMPLATES), vars);
    const content = fillTemplate(pick(CONTENT_TEMPLATES), vars);

    const publishDate = randomDateWithinDays(30);

    news.push({
      id: i + 1,
      title: title,
      summary: summary,
      content: content,
      source: pick(SOURCES),
      category: cat.key,
      coverUrl: '',
      publishDate: publishDate,
      hotScore: randInt(1000, 150000),
      url: `https://example.com/news/${Date.now()}-${i + 1}`
    });
  }

  return shuffle(news);
}

function buildVarsForCategory(key) {
  const companies = ['华为', '腾讯', '阿里巴巴', '百度', '字节跳动', '小米', '网易', '美团', '京东', '拼多多', '微软', '谷歌', '苹果', '特斯拉', '英伟达', 'Meta', '亚马逊'];
  const techs = ['全栈自研', '新一代', '突破性', '革命性', '颠覆性', '全球首创', '自主可控', '纳米级'];
  const movies = ['流浪地球', '黑神话', '哪吒之魔童闹海', '封神', '长津湖', '满江红', '无名', '深海', '长安三万里', '消失的她'];
  const singers = ['周杰伦', '林俊杰', '陈奕迅', '薛之谦', '毛不易', '邓紫棋', '王菲', '张学友'];
  const teams = ['曼城', '阿森纳', '利物浦', '曼联', '皇马', '巴萨', '拜仁', '国米', '湖人', '勇士', '凯尔特人', '掘金'];
  const players = ['梅西', 'C罗', '姆巴佩', '哈兰德', '詹姆斯', '库里', '约基奇', '字母哥'];
  const games = ['黑神话：悟空', 'GTA6', '艾尔登法环', '塞尔达传说', '原神', '王者荣耀', '和平精英', '赛博朋克2077', '最终幻想'];
  const models = ['Model Q', 'Model 3', 'Model Y', '海豹', '汉', '唐', '宋PLUS', '理想L9', '蔚来ET7', '小鹏G9', 'SU7', '问界M9'];
  const missions = ['探月工程', '火星探测', '空间站建设', '深海科考', '量子通信', '核聚变实验', '引力波探测'];

  const vars = {
    company: pick(companies),
    product: pick(['AI芯片', '操作系统', '数据库', '大模型', '智能座舱', '自动驾驶平台']),
    tech: pick(techs),
    nm: pick([2, 3, 5, 7]),
    num: randInt(1, 99),
    percent: randInt(5, 99),
    ver: pick(['3', '4', '5', '6', '7', 'Max', 'Pro', 'Ultra']),
    chip: pick(['昇腾', '鲲鹏', '天玑', '骁龙', '酷睿', '霄龙', '雷鸟']),
    point: randInt(3, 6) * 1000 + randInt(10, 99) * 10,
    bps: pick([25, 50, 75]),
    q: pick(['1', '2', '3', '4']),
    year: 2025 + randInt(0, 5),
    y2: 2026 + randInt(0, 5),
    tournament: pick(['世界杯', '欧洲杯', '欧冠', 'NBA总决赛', '奥运会']),
    league: pick(['英超', '西甲', '德甲', '意甲', 'NBA', '中超']),
    country: pick(['中国', '美国', '德国', '日本', '法国', '英国', '巴西']),
    rank: pick(['一', '二', '三']),
    n: pick(['2', '3', '4', '5', '6', '10']),
    next: pick(['6', '7', '8', '9']),
    actor: pick(['吴京', '刘德华', '沈腾', '张译', '易烊千玺', '黄渤']),
    movie: pick(movies),
    singer: pick(singers),
    album: pick(['时光机', '岁月神偷', '青春纪念册', '未来可期', '梦想家', '星空']),
    drama: pick(['狂飙', '人世间', '三体', '漫长的季节', '繁花', '庆余年']),
    celebrity: pick(movies),
    award: pick(['奥斯卡', '金棕榈', '金球奖', '金鸡奖', '金像奖', '柏林金熊']),
    conference: pick(['气候大会', '人权理事会', '数字合作', '可持续发展', '海洋保护']),
    act: pick(['AI监管', '数据保护', '反垄断', '气候', '网络安全']),
    topic: pick(['人工智能', '数字经济', '碳中和', '乡村振兴', '共同富裕', '高质量发展', '创新驱动', '民生保障']),
    disaster: pick(['台风', '地震', '洪水', '飓风', '火山喷发']),
    city: pick(['北京', '上海', '洛杉矶', '巴黎', '东京', '悉尼', '莫斯科']),
    event: pick(['奥运会', '世界杯', '世博会', '亚运会']),
    goal: pick(['碳中和', '无贫困', '零饥饿', '性别平等', '清洁水']),
    transport: pick(['铁路', '公路', '民航', '地铁', '城轨']),
    service: pick(['生活圈', '医疗圈', '教育圈', '养老圈', '商业圈']),
    subject: pick(['人工智能', '编程', '劳动教育', '心理健康', '金融素养']),
    game: pick(games),
    score: randInt(85, 98),
    model: pick(models)
  };
  return vars;
}

function httpsGetJson(url, timeout) {
  return new Promise(function (resolve, reject) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, timeout || 8000);
    const req = https.get(url, { signal: controller.signal }, function (res) {
      clearTimeout(timer);
      if (res.statusCode < 200 || res.statusCode >= 300) {
        reject(new Error('HTTP ' + res.statusCode));
        res.resume();
        return;
      }
      const chunks = [];
      res.on('data', function (c) { chunks.push(c); });
      res.on('end', function () {
        try {
          const text = Buffer.concat(chunks).toString('utf8');
          resolve(JSON.parse(text));
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', function (e) {
      clearTimeout(timer);
      reject(e);
    });
  });
}

function tryFetchApiNews() {
  const apis = [
    {
      url: 'https://hacker-news.firebaseio.com/v0/topstories.json',
      transform: function (ids) {
        if (!Array.isArray(ids)) return null;
        const sampleIds = ids.slice(0, 10);
        return Promise.all(sampleIds.map(function (id) {
          return httpsGetJson('https://hacker-news.firebaseio.com/v0/item/' + id + '.json', 5000).catch(function () { return null; });
        })).then(function (items) {
          return items.filter(function (x) { return x && x.title; }).map(function (item, idx) {
            return {
              id: idx + 1,
              title: item.title,
              summary: (item.text || '').replace(/<[^>]+>/g, '').substring(0, 120) || '来自 Hacker News 的热门科技资讯。',
              content: (item.text || '').replace(/<[^>]+>/g, '') || '该资讯来自 Hacker News，原文请点击查看原文链接。\n\nHacker News 是全球知名的科技新闻聚合社区，聚集了大量创业者、程序员和科技爱好者。',
              source: 'Hacker News',
              category: 'tech',
              coverUrl: '',
              publishDate: item.time ? new Date(item.time * 1000).toISOString() : new Date().toISOString(),
              hotScore: (item.score || 100) * randInt(30, 80),
              url: item.url || 'https://news.ycombinator.com/item?id=' + item.id
            };
          });
        });
      }
    }
  ];

  let chain = Promise.reject(new Error('none'));
  apis.forEach(function (api) {
    chain = chain.catch(function () {
      return httpsGetJson(api.url, 10000).then(api.transform);
    });
  });
  return chain;
}

function ensureDataFile() {
  const dataDir = path.resolve(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, 'data.json');
}

function main() {
  console.log('[fetch-data] 开始获取资讯数据...');

  const dataPath = ensureDataFile();
  const mockData = generateMockData(40);

  tryFetchApiNews().then(function (apiNews) {
    if (!apiNews || !Array.isArray(apiNews) || apiNews.length < 5) {
      throw new Error('API数据不足或不可用');
    }
    console.log('[fetch-data] API获取成功，共 ' + apiNews.length + ' 条，补充示例数据至 40 条');
    const usedIds = new Set(apiNews.map(function (n) { return n.title; }));
    let nextId = apiNews.length + 1;
    mockData.forEach(function (item) {
      if (usedIds.has(item.title)) return;
      item.id = nextId++;
      apiNews.push(item);
    });
    const final = apiNews.slice(0, 40).map(function (n, i) { n.id = i + 1; return n; });
    fs.writeFileSync(dataPath, JSON.stringify(final, null, 2), 'utf8');
    console.log('[fetch-data] 已写入 ' + final.length + ' 条数据到 ' + path.relative(process.cwd(), dataPath));
  }).catch(function (err) {
    console.log('[fetch-data] 外部API不可用 (' + (err && err.message || err) + ')，使用生成的示例数据');
    fs.writeFileSync(dataPath, JSON.stringify(mockData, null, 2), 'utf8');
    console.log('[fetch-data] 已写入 ' + mockData.length + ' 条示例数据到 ' + path.relative(process.cwd(), dataPath));
  });
}

main();
