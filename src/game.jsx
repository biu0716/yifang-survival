import React, { useState, useMemo, useEffect, useRef } from "react";
import { Brain, Coins, Crown, Zap, RotateCcw, ChevronRight, Send, Clock, FileText, Sliders, Wine, GripVertical, Gauge, Flame } from "lucide-react";

/* =========================================================================
   乙游 · Party-B Survival
   -------------------------------------------------------------------------
   ▷ 每局从 POOL 随机抽 RUN_LEN 关、随机排序，末尾接固定 BOSS。
   ▷ 四维：理智 sanity / 钱 money / 尊严 dignity / 能力 skill
   ▷ 场景类型 type：
       choice  选择题
       swatch  选色陷阱
       barrage 限时连环 call
       clicker 改稿地狱
       slider  提案精力分配
       rhythm  酒桌敬酒（节奏）
       drag    首屏排版（拖拽排序）
       blitz   二选一快速反应
     所有交互场景参数化，加同类场景=只写数据。
     每种玩法玩完都调 onResolve({effects, feedback}) 走统一结算。
   ========================================================================= */

const RUN_LEN = 7;
// 是否显示右上角「✏️ 改文字」编辑器入口。
// 公开版（小红书传播）设为 false 隐藏；作者本地改稿时改成 true。
const SHOW_EDITOR = false;
const START_STATS = { sanity: 80, money: 50, dignity: 70, skill: 10 };

const STAT_META = {
  sanity:  { label: "理智", icon: Brain, color: "#67e8f9" },
  money:   { label: "钱包",   icon: Coins, color: "#fbbf24" },
  dignity: { label: "尊严", icon: Crown, color: "#f472b6" },
  skill:   { label: "手艺", icon: Zap,   color: "#a3e635" },
};
const LEVELS = [
  {
    "min": 80,
    "name": "乙方之神",
    "sub": "甲方见了你也得先发一句：老师在吗"
  },
  {
    "min": 60,
    "name": "乙方总监",
    "sub": "开始能笑着拒绝一些离谱需求"
  },
  {
    "min": 40,
    "name": "资深乙方",
    "sub": "改稿改到通灵，挨骂挨到免疫"
  },
  {
    "min": 20,
    "name": "初级乙方",
    "sub": "已经学会把「收到」打出工伤感"
  },
  {
    "min": 0,
    "name": "实习乙方",
    "sub": "甲方说啥你都点头：好的好的，马上马上"
  }
];
const levelOf = (s) => LEVELS.find((l) => s >= l.min) || LEVELS[LEVELS.length - 1];
const clamp = (n) => Math.max(0, Math.min(100, n));
const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/* ============================== 关卡池 POOL ============================== */
const POOL = [
  {
    "id": "crisp",
    "type": "choice_retry",
    "tag": "形容词迷宫",
    "speaker": "甲方·Robert",
    "title": "写得脆一点",
    "demand": "这段新闻稿太肉了，读着黏糊。我要那种「脆」的感觉，懂吗？不是硬，也不是短，也不是网感，就是脆。你先改几版我看看。",
    "source": "本次 OTA 升级将围绕辅助驾驶与数字座舱两大核心体验，带来多项功能新增与优化，为用户提供更加便捷、智能、安心的出行体验。",
    "choices": [
      {
        "text": "一次 OTA，12 项升级。辅助驾驶更顺，座舱更好用。",
        "feedback": "Robert：「太直了，有点像说明书，不够脆。」"
      },
      {
        "text": "重磅 OTA 焕新来袭，辅助驾驶与数字座舱全面升级，开启智慧出行新体验。",
        "feedback": "Robert：「太端着了，稿味太重，不脆。」"
      },
      {
        "text": "你的车，这次又偷偷变聪明了。",
        "feedback": "Robert：「太轻了，不够有品牌感。」"
      }
    ],
    "finalFeedback": "Robert：「你还是没 get 到。我要的是那种——脆，但是有质感；轻，但是不轻浮；高级，但是别装。」 恭喜，你正式进入「甲方形容词迷宫」。",
    "effects": {
      "sanity": -14,
      "skill": 6,
      "dignity": -4
    }
  },
  {
    "id": "logo",
    "type": "resize",
    "tag": "改 LOGO",
    "speaker": "甲方·Jessica",
    "title": "logo 再大一点",
    "demand": "这个 logo 有点 too subtle 了。Design sense 我懂，但这次重点是 brand exposure——你把它调大点，要让用户第一眼就 get 到是我们家的，别还得找半天 where is the logo。",
    "posterTitle": "全新 OTA · 智启未来",
    "bands": {
      "tiny": "还是有点 subtle，我老板可能以为这钱白花了。",
      "small": "有进步，但 presence 还不够 strong，再 push 一点。",
      "mid": "差不多了，但还能更 hero 一点。",
      "good": "Exactly！这才有 brand exposure。",
      "huge": "有点 aggressive，但我喜欢。"
    },
    "winFb": "Jessica：「Exactly！这才有 brand exposure。」行，产品可以看不清，但 logo 必须大到老板安心。",
    "costFb": "Jessica：「有点 aggressive，but I like it。」主视觉当场阵亡，logo 独自美丽。老板的安全感拉满，你的设计尊严归零。",
    "holdFb": "你坚持保留了呼吸感。Jessica 礼貌地沉默三秒：「我懂你的 design logic，但老板可能不太懂。」你守住了美学，丢了甲方的信任。"
  },
  {
    "id": "friday",
    "type": "choice",
    "tag": "周五夺命",
    "speaker": "甲方·李姐",
    "title": "今晚到底接不接",
    "demand": "周五 18:01：「这版周一要用，今晚帮我改完哈～辛苦啦🙏」",
    "choices": [
      {
        "text": "李姐，加急可以，加急费按合同走哈。",
        "effects": {
          "money": 15,
          "dignity": 10,
          "sanity": -5,
          "skill": 5
        },
        "feedback": "你把「辛苦啦」翻译成了「加急费」。李姐已读不回，但规矩立住了。"
      },
      {
        "text": "好的李姐！我马上安排！",
        "effects": {
          "sanity": -15,
          "dignity": -8,
          "skill": 5
        },
        "feedback": "你的周五夜归甲方所有。凌晨两点，你还在和字体搏斗。"
      },
      {
        "text": "李姐我在外面，回去看到尽快弄～",
        "effects": {
          "sanity": 5
        },
        "feedback": "你逃过了今晚，没逃过周六周日。命运只是换了个日期下手。"
      }
    ]
  },
  {
    "id": "kpi",
    "type": "choice",
    "tag": "压预算",
    "speaker": "甲方·赵经理",
    "title": "KPI 与预算的量子纠缠",
    "demand": "阅读量要 10万+，最好全网刷屏。预算嘛……先按 500 块来，效果好了再追加！",
    "choices": [
      {
        "text": "10万+ 和 500 预算之间隔着一个银河系，我先给您一版现实点的目标？",
        "effects": {
          "dignity": 10,
          "skill": 10,
          "sanity": -3
        },
        "feedback": "你笑着把预期拉回地球。赵经理也笑了，但他记住了这句。"
      },
      {
        "text": "好的！我尽力冲！",
        "effects": {
          "sanity": -15,
          "skill": 5,
          "money": -5
        },
        "feedback": "你开始用爱发电，还顺手自掏腰包投了点流。数据热了，钱包凉了。"
      },
      {
        "text": "要不……买点数据？",
        "effects": {
          "sanity": 5,
          "dignity": -10,
          "skill": -5,
          "money": -8
        },
        "feedback": "10万+ 达成，其中 9万9 像是同一个机器人家族。甲方很满意，你很心虚。"
      }
    ]
  },
  {
    "id": "pitch",
    "type": "choice",
    "tag": "免费比稿",
    "speaker": "甲方·新客户",
    "title": "「先出个方案看看」",
    "demand": "你们先免费出个完整方案，我们内部看着合适就签。大家不都这么合作嘛！",
    "choices": [
      {
        "text": "方向可以先聊，完整方案走付费 brief，这样双方都省事。",
        "effects": {
          "dignity": 12,
          "skill": 8,
          "money": 5,
          "sanity": -2
        },
        "feedback": "你守住了创意的价格。对方犹豫了一下，居然同意了。"
      },
      {
        "text": "（连夜做了 30 页方案）",
        "effects": {
          "sanity": -18,
          "skill": 8,
          "money": -3,
          "dignity": -8
        },
        "feedback": "三个月后，你在另一家公司的 campaign 里看见了它。连标题都没怎么改。"
      },
      {
        "text": "我先给个精简 demo，思路给到，细节签了再展开。",
        "effects": {
          "skill": 12,
          "dignity": 5,
          "sanity": 3
        },
        "feedback": "你露了一手，但没把家底掏空。成年人比稿，就该这样保命。"
      }
    ]
  },
  {
    "id": "owner",
    "type": "choice",
    "tag": "老板施压",
    "speaker": "你的老板",
    "title": "「关系维护一下」",
    "demand": "甲方是大客户，这次先免费加个班，把关系维护一下。钱的事后面都好说，懂吧？",
    "choices": [
      {
        "text": "加急费还是得走，这是流程，也是保护团队。",
        "effects": {
          "dignity": 15,
          "money": 10,
          "sanity": -10,
          "skill": 5
        },
        "feedback": "你守住了底线。老板嘴上说「行吧」，心里给你记了一笔小账。"
      },
      {
        "text": "这次可以帮，但我会写进复盘，下次按加急流程走。",
        "effects": {
          "sanity": 5,
          "dignity": 5,
          "skill": 12
        },
        "feedback": "你给了台阶，也留下证据。很乙方，很会活。"
      },
      {
        "text": "（默默接了，免费的）",
        "effects": {
          "sanity": -12,
          "dignity": -12,
          "money": -5,
          "skill": 3
        },
        "feedback": "你成了团队里「最好沟通的那个」。翻译一下：最容易被薅的那个。"
      }
    ]
  },
  {
    "id": "copyright",
    "type": "choice",
    "tag": "踩版权",
    "speaker": "甲方·王总",
    "title": "字体能用免费的吧",
    "demand": "这字体好看，但授权也太贵了。你找个免费的差不多就行，反正应该没人查吧？",
    "choices": [
      {
        "text": "我换成开源可商用字体，视觉尽量接近，也不踩雷。",
        "effects": {
          "skill": 12,
          "dignity": 8,
          "sanity": -3
        },
        "feedback": "你换了字体，甲方没看出差别，你躲过一封律师函。"
      },
      {
        "text": "好的，就用这个。",
        "effects": {
          "sanity": 5,
          "money": -10,
          "dignity": -5,
          "skill": -3
        },
        "feedback": "三个月后，索赔函到了。王总第一句：「这不是你们做的吗？」"
      },
      {
        "text": "王总，版权风险我得跟您书面确认一下。",
        "effects": {
          "dignity": 10,
          "skill": 8,
          "sanity": -2
        },
        "feedback": "你留下了白纸黑字。甲方嫌你麻烦，但你晚上睡得香。"
      }
    ]
  },
  {
    "id": "family",
    "type": "choice",
    "tag": "家属审稿",
    "speaker": "甲方·王总",
    "title": "我女儿说这个不好看",
    "demand": "我把方案发给我女儿看了，她说这个颜色像她讨厌的同桌。你换一下。",
    "choices": [
      {
        "text": "令千金感受很直观！不过这版是按品牌规范来的，我给您讲下逻辑？",
        "effects": {
          "skill": 8,
          "dignity": 5,
          "sanity": -3
        },
        "feedback": "你先接住情绪，再守住规范。王总：「嗯……那我再问问她。」"
      },
      {
        "text": "好的，换成她喜欢的颜色。",
        "effects": {
          "sanity": -8,
          "dignity": -8,
          "skill": -2
        },
        "feedback": "品牌主色，最终由一位初中生拍板。品牌部沉默了。"
      },
      {
        "text": "要不请令千金当我们兼职创意总监？",
        "effects": {
          "sanity": 8,
          "dignity": -5
        },
        "feedback": "王总认真思考了三秒。你开始后悔自己嘴快。"
      }
    ]
  },
  {
    "id": "trend",
    "type": "choice",
    "tag": "蹭热点",
    "speaker": "甲方·赵经理",
    "title": "整个杜蕾斯那种",
    "demand": "今天这热点很火，我们也蹭一下！要像杜蕾斯那种，又妙又敢，下班前发，预算没有。",
    "choices": [
      {
        "text": "这个热点跟品牌关系有点远，硬蹭容易尴尬。我换个更稳的角度。",
        "effects": {
          "skill": 12,
          "dignity": 8,
          "sanity": -3
        },
        "feedback": "你拦下了一次强行玩梗。品牌没出圈，但也没出事。"
      },
      {
        "text": "（30 分钟憋出一条，发了）",
        "effects": {
          "sanity": -10,
          "skill": 5,
          "dignity": -3
        },
        "feedback": "阅读量一般，评论区安静。赵经理：「就这？」你：「至少没翻车。」"
      },
      {
        "text": "好的，蹭！",
        "effects": {
          "sanity": -12,
          "dignity": -10,
          "money": -5
        },
        "feedback": "评论区炸了，稿子连夜删。热点是蹭上了，火也烧到自己身上了。"
      }
    ]
  },
  {
    "id": "crisis",
    "type": "choice",
    "tag": "危机公关",
    "speaker": "甲方·张总监",
    "title": "竞品今晚发新车了",
    "demand": "竞品刚官宣新车，参数还压我们一头！老板说今晚必须发声明回应，直接硬刚！",
    "choices": [
      {
        "text": "硬刚容易被带着走，我建议发我们自己的节奏稿，不接它的招。",
        "effects": {
          "skill": 18,
          "dignity": 10,
          "sanity": -5
        },
        "feedback": "你把一场对线，掰回了一次品牌发声。张总监嘴上没夸，表情已经服了。"
      },
      {
        "text": "好的，连夜出战斗檄文。",
        "effects": {
          "sanity": -15,
          "skill": 8,
          "dignity": -3
        },
        "feedback": "两边粉丝吵了一夜，热度是有了，但大家只记住了「吵起来了」。"
      },
      {
        "text": "先冷处理，明早看舆情数据再决定。",
        "effects": {
          "sanity": 5,
          "skill": 5,
          "dignity": 3
        },
        "feedback": "你忍住了手痒。第二天，竞品自己翻了个小车。沉默突然变高级。"
      }
    ]
  },
  {
    "id": "weather",
    "type": "choice",
    "tag": "现场救火",
    "speaker": "甲方·李姐",
    "title": "试驾活动，下雨了",
    "demand": "户外试驾开始前两小时，暴雨直接砸下来。媒体老师都在路上了，甲方群里疯狂 @ 你：怎么办？！",
    "choices": [
      {
        "text": "启动雨天预案：转室内静态+短途试驾，话术我发群里。",
        "effects": {
          "skill": 20,
          "dignity": 12,
          "sanity": -5
        },
        "feedback": "你十分钟拉出预案，媒体老师还夸「安排得挺稳」。这就是提前做功课的爽。"
      },
      {
        "text": "（手忙脚乱临时找场地）",
        "effects": {
          "sanity": -18,
          "money": -10,
          "skill": 5
        },
        "feedback": "活动勉强办成了，你折寿三年，还垫了一笔场地费。"
      },
      {
        "text": "建议改期，安全第一。",
        "effects": {
          "sanity": 3,
          "dignity": 5,
          "money": -5,
          "skill": 3
        },
        "feedback": "安全是安全了。甲方看着改期成本，脸色比天还阴。"
      }
    ]
  },
  {
    "id": "beautify",
    "type": "choice",
    "tag": "改数据",
    "speaker": "甲方·赵经理",
    "title": "数据能美化一下吗",
    "demand": "复盘里这个转化率有点难看，你帮我「美化」一下，老板要看的，懂吧？",
    "choices": [
      {
        "text": "数据不能改，但我可以换个更有利的口径来讲。",
        "effects": {
          "skill": 15,
          "dignity": 10,
          "sanity": -3
        },
        "feedback": "你没撒谎，只是会摆重点了。乙方的分寸感，又救你一命。"
      },
      {
        "text": "（把小数点往后挪了挪）",
        "effects": {
          "sanity": -5,
          "dignity": -12,
          "skill": -5,
          "money": 3
        },
        "feedback": "报告漂亮了。下季度一对数，背锅位已经开始发光。"
      },
      {
        "text": "赵经理，造假这个我真不能做。",
        "effects": {
          "dignity": 12,
          "sanity": -3,
          "money": -5
        },
        "feedback": "你拒绝了。客户可能会不爽，但你的职业寿命还在。"
      }
    ]
  },
  {
    "id": "payment",
    "type": "choice",
    "tag": "催尾款",
    "speaker": "甲方·财务",
    "title": "尾款的薛定谔状态",
    "demand": "项目做完三个月了。「尾款下周一定打哈～最近流程慢，你懂的。」这是第四个下周。",
    "choices": [
      {
        "text": "理解～我把验收单和账期再发您，麻烦帮忙推进下，辛苦！",
        "effects": {
          "skill": 10,
          "dignity": 8,
          "money": 10,
          "sanity": -3
        },
        "feedback": "你用文件代替情绪输出。神奇的是，尾款这次真的到了。"
      },
      {
        "text": "好的好的，那我再等等。",
        "effects": {
          "sanity": -8,
          "money": -10,
          "dignity": -5
        },
        "feedback": "又一个下周，又一张饼。尾款逐渐变成都市传说。"
      },
      {
        "text": "如果这周还没到账，下个项目我们先暂停哈。",
        "effects": {
          "money": 12,
          "dignity": 10,
          "sanity": -5
        },
        "feedback": "你硬气了一次，钱到账了。关系也冷了一点，但银行卡热了。"
      }
    ]
  },
  {
    "id": "abstract",
    "type": "choice",
    "tag": "要网感",
    "speaker": "甲方·王总",
    "title": "你们年轻人懂，整个抽象的",
    "demand": "现在不是流行发疯文学吗？你们年轻人懂网感，给品牌也整一条，要能爆的！就拿这次新车 OTA 升级——你来发个疯。",
    "choices": [
      {
        "text": "我不管了我什么都不想干，我只想一脚油门冲进高速的尽头，把所有 deadline 和甲方甩在身后，再也不回头啊啊啊啊——",
        "effects": {
          "skill": 4,
          "sanity": -6,
          "dignity": -2
        },
        "feedback": "转疯了，两万转发，评论区全在喊「嘴替」。可惜没几个人记得这是卖车的——热度全给了情绪，一点没沾品牌。"
      },
      {
        "text": "我的车昨晚趁我睡觉偷偷变聪明了。OTA 推完，它现在并线比我稳、泊车比我准，半夜还知道把空调调到我爱的 23 度。我坐在驾驶座上像个多余的人类——但我好爱这种被照顾的感觉。",
        "effects": {
          "skill": 16,
          "dignity": 8,
          "sanity": -4
        },
        "feedback": "发疯归发疯，落点全在 OTA 和智能驾驶上。小爆，评论区都在问是哪台车。王总难得没挑刺：「这个……还行嘛。」"
      },
      {
        "text": "这一次，我们重新定义智能出行。OTA 焕新升级，让每一程都更懂你。",
        "effects": {
          "sanity": -8,
          "skill": 2,
          "dignity": -3
        },
        "feedback": "王总皱眉：「这哪叫发疯？这不就是你平时那套话术。」零转发。他转头刷起了别人家的爆款。"
      }
    ]
  },
  {
    "id": "bothand",
    "type": "choice",
    "tag": "既要又要",
    "speaker": "甲方·赵经理",
    "title": "一句话的终极需求",
    "demand": "文案要高级又接地气，要短但信息全，要有传播感但不能太营销。懂我意思吧？",
    "choices": [
      {
        "text": "懂，我给您 ABC 三个方向，每版先抓一个重点，您先选方向。",
        "effects": {
          "skill": 15,
          "dignity": 8,
          "sanity": -5
        },
        "feedback": "你把玄学需求拆成了选择题。甲方终于有机会做一个正常决定。"
      },
      {
        "text": "（试图一句话满足全部，改了二十版）",
        "effects": {
          "sanity": -18,
          "skill": 8,
          "dignity": -3
        },
        "feedback": "那句「高级接地气简短完整有传播但不营销」的神文案，至今没有出生。"
      },
      {
        "text": "这几个要求有点互相打架，我们先排个优先级？",
        "effects": {
          "skill": 12,
          "dignity": 10,
          "sanity": -2
        },
        "feedback": "你点破了矛盾。赵经理愣了愣：「那……先要传播吧。」"
      }
    ]
  },
  {
    "id": "report",
    "type": "choice",
    "tag": "日报轰炸",
    "speaker": "甲方·赵经理",
    "title": "我要随时知道进度",
    "demand": "以后每天早中晚各同步一次进度，随时在线哈。我这个人比较喜欢掌控感。",
    "choices": [
      {
        "text": "我每天固定一次书面同步，紧急事随时沟通，这样信息更清楚。",
        "effects": {
          "skill": 12,
          "dignity": 8,
          "sanity": -3
        },
        "feedback": "你用「固定节奏」替换了「随时待命」。赵经理居然觉得还挺省心。"
      },
      {
        "text": "好的，三次同步安排上！",
        "effects": {
          "sanity": -15,
          "dignity": -5,
          "skill": 3
        },
        "feedback": "你一天有一半时间在写「目前还在推进中」。工作本体反而没空做。"
      },
      {
        "text": "（默默把手机调静音）",
        "effects": {
          "sanity": 8,
          "dignity": -3,
          "skill": -3
        },
        "feedback": "你安静了一下午。晚上打开手机，47 条未读正在等你还债。"
      }
    ]
  },
  {
    "id": "topboss",
    "type": "choice",
    "tag": "大老板拍板",
    "speaker": "甲方·董事长",
    "title": "我觉得不行，推翻重来",
    "demand": "做了一个月的方案，甲方大老板今天第一次看。他扫了一眼：「方向不对，重做。」",
    "choices": [
      {
        "text": "董事长，能不能说下您理想中的方向？我们对齐了再动手。",
        "effects": {
          "skill": 15,
          "dignity": 8,
          "sanity": -5
        },
        "feedback": "你从空气里挖出了一句具体需求，省下了又一个月的盲改。"
      },
      {
        "text": "好的，我们重做！",
        "effects": {
          "sanity": -20,
          "skill": 5,
          "dignity": -5
        },
        "feedback": "一个月归零。新方向是什么？没人知道，董事长可能也不知道。"
      },
      {
        "text": "（小声）这个方向是之前对接人定的……",
        "effects": {
          "dignity": 5,
          "sanity": -5,
          "skill": 3
        },
        "feedback": "你说出了真相。会议室安静了，对接人的脸更安静。"
      }
    ]
  },
  {
    "id": "verbal",
    "type": "choice",
    "tag": "口头需求",
    "speaker": "甲方·李姐",
    "title": "电梯里说的那个",
    "demand": "我上午在电梯里跟你说的那个改动，你做了吧？什么？你不记得？我明明说了啊！",
    "choices": [
      {
        "text": "李姐，这种我一般会发您文字确认一下，免得我理解跑偏～",
        "effects": {
          "skill": 12,
          "dignity": 8,
          "sanity": -3
        },
        "feedback": "你温柔地立了规矩：口说无凭。下次她真的开始发文字了。"
      },
      {
        "text": "啊对对对！我这就补上！",
        "effects": {
          "sanity": -12,
          "skill": 3,
          "dignity": -5
        },
        "feedback": "你假装记得，然后连夜脑补了一版「她可能想说的」。"
      },
      {
        "text": "李姐，您当时好像没说这个……",
        "effects": {
          "dignity": 5,
          "sanity": -5
        },
        "feedback": "罗生门开启。最后谁也说不清，但改的人还是你。"
      }
    ]
  },
  {
    "id": "allfest",
    "type": "choice",
    "tag": "节日海报",
    "speaker": "甲方·王总",
    "title": "每个节都得有海报",
    "demand": "小年、立春、情人节、元宵……这些节我们都得发海报刷存在感！都安排上，今天先出一张！",
    "choices": [
      {
        "text": "我做一套节日海报模板库，后面直接套，省时也统一。",
        "effects": {
          "skill": 15,
          "dignity": 5,
          "sanity": -3
        },
        "feedback": "你把无穷无尽的节，压缩成了一套模板。人类文明感谢你。"
      },
      {
        "text": "（一个个手动做，做到怀疑人生）",
        "effects": {
          "sanity": -18,
          "skill": 5,
          "dignity": -3
        },
        "feedback": "你过完了一整年的节，但没有一个节真正属于你。"
      },
      {
        "text": "王总，这些节和品牌关系不大，要不挑两个重点做？",
        "effects": {
          "dignity": 8,
          "skill": 8,
          "sanity": -2,
          "money": -3
        },
        "feedback": "你劝掉了大部分。王总想了想：「那端午总得发吧？」"
      }
    ]
  },
  {
    "id": "blame",
    "type": "choice",
    "tag": "背锅",
    "speaker": "甲方·赵经理",
    "title": "这锅你们先背一下",
    "demand": "内部出了点纰漏被老板批了，赵经理找你：「就说是你们执行没到位，先把这事圆过去，行吧？」",
    "choices": [
      {
        "text": "我先帮您把事实和时间线理清楚，这样对您也更稳。",
        "effects": {
          "skill": 15,
          "dignity": 12,
          "sanity": -5
        },
        "feedback": "你没背锅，还递了台阶。赵经理松了口气，也知道你不是软柿子。"
      },
      {
        "text": "行，这锅我们背。",
        "effects": {
          "sanity": -10,
          "dignity": -15,
          "skill": 3
        },
        "feedback": "锅背上了。以后有锅，对方第一个想到的还是你。恭喜成为指定锅位。"
      },
      {
        "text": "赵经理，这真不是我们的问题。",
        "effects": {
          "dignity": 8,
          "sanity": -5,
          "money": -5
        },
        "feedback": "你硬顶回去了。事是清白了，关系也冷了。"
      }
    ]
  },
  {
    "id": "buzzword",
    "type": "keyword_mix",
    "tag": "热词融合",
    "speaker": "甲方·张总监",
    "title": "加点 AI 大模型元素",
    "demand": "这页是发布会茶歇区介绍，但老板说整场活动都得有 AI 感。你把世界模型、多模态、AIGC 这些往里融融——别管茶歇跟 AI 有没有关系，主要是老板看 PPT 时觉得我们很前沿。",
    "source": "发布会现场设置茶歇区，为媒体嘉宾提供咖啡、甜点与简餐，方便嘉宾在活动间隙交流休息。",
    "words": [
      "世界模型",
      "多模态",
      "AIGC",
      "端侧 AI",
      "Skills",
      "自然语言"
    ]
  },
  {
    "id": "poach",
    "type": "choice",
    "tag": "被挖角",
    "speaker": "甲方·王总",
    "title": "要不来我们这边干？",
    "demand": "合作久了，王总私下问你：「你这么能干，来我们公司做 in-house 吧，待遇好说。」",
    "choices": [
      {
        "text": "谢谢王总认可！我先把手上项目交付好，后面我们正式聊。",
        "effects": {
          "skill": 10,
          "dignity": 8,
          "money": 5,
          "sanity": 2
        },
        "feedback": "你没失礼，也没上头。成年人的机会，先放进抽屉里。"
      },
      {
        "text": "好啊！我明天就辞职！",
        "effects": {
          "sanity": 5,
          "money": -5,
          "dignity": -3,
          "skill": -3
        },
        "feedback": "你冲动答应了。三个月后发现，甲方内部比乙方还乙方。"
      },
      {
        "text": "谢谢王总，但我还是更适合现在这种合作方式。",
        "effects": {
          "dignity": 8,
          "sanity": 5,
          "skill": 3
        },
        "feedback": "你婉拒了。王总笑笑：「想好了随时找我。」关系反而更稳。"
      }
    ]
  },
  {
    "id": "nodeadline",
    "type": "choice",
    "tag": "大改不改期",
    "speaker": "甲方·李姐",
    "title": "大改一版，时间不变",
    "demand": "方案推翻重来，框架全换。哦对，交付时间还是后天哈，这个不能动。",
    "choices": [
      {
        "text": "改动量翻倍，要么调时间，要么减范围，您选一个？",
        "effects": {
          "skill": 15,
          "dignity": 10,
          "sanity": -3
        },
        "feedback": "你把「既要又要」变成了一道选择题。李姐沉默后选了减范围。"
      },
      {
        "text": "好的，连夜赶！",
        "effects": {
          "sanity": -20,
          "skill": 8,
          "dignity": -5
        },
        "feedback": "后天交了，质量你不敢细看，黑眼圈倒是非常真诚。"
      },
      {
        "text": "做不完就是做不完，我先保核心内容。",
        "effects": {
          "sanity": 5,
          "skill": 8,
          "dignity": 8,
          "money": -3
        },
        "feedback": "你守住了底线和睡眠。李姐不太高兴，但也挑不出毛病。"
      }
    ]
  },
  {
    "id": "black",
    "type": "swatch",
    "tag": "选色陷阱",
    "speaker": "甲方·王总",
    "title": "五彩斑斓的黑",
    "demand": "我朋友是搞艺术的，他说主色要「五彩斑斓的黑」。你从这几个里选一个最有感觉的黑。",
    "palette": [
      "#0a0a0a",
      "#0c0b0d",
      "#090b0a",
      "#0d0a0c",
      "#0a0c0d",
      "#0b0a09"
    ],
    "rejects": [
      "不对，这个太普通了，黑得很平。",
      "嗯……还差点那个味儿。",
      "你是不是没 get 到我朋友的意思？",
      "就是要黑，但不能只是黑，你懂吧？"
    ],
    "okMsg": "对！就是这个！我就说你有审美！",
    "giveupMsg": "算了，就刚才那个吧，反正也快交了。"
  },
  {
    "id": "gray",
    "type": "swatch",
    "tag": "选色陷阱",
    "speaker": "甲方·王总",
    "title": "高级灰",
    "demand": "背景用那种「高级灰」。不要太灰，也别不够灰，要一看就很贵的灰。",
    "palette": [
      "#3a3a3c",
      "#3b3a3a",
      "#393b3a",
      "#3a3b3c",
      "#3b3a3c",
      "#393a39"
    ],
    "rejects": [
      "太灰了，有点像没洗干净。",
      "这个不够高级，像默认色。",
      "这个灰没有情绪价值。",
      "再往贵的方向灰一点。"
    ],
    "okMsg": "对，就是这个高级灰！有内味了。",
    "giveupMsg": "算了，就这个吧，再挑天都亮了。"
  },
  {
    "id": "navy",
    "type": "swatch",
    "tag": "选色陷阱",
    "speaker": "甲方·赵经理",
    "title": "商务藏青",
    "demand": "主色要那种「商务但不老气」的藏青。你凭感觉挑一个，要稳，还要精神。",
    "palette": [
      "#1a2740",
      "#19283f",
      "#1b2742",
      "#1a2842",
      "#192740",
      "#1b2841"
    ],
    "rejects": [
      "太沉了，像年会追悼会。",
      "不够商务，有点像校服。",
      "这个青没有精气神。",
      "再精神一点，但别太活泼。"
    ],
    "okMsg": "对，就是这个！稳，但是没死气。",
    "giveupMsg": "算了，就这个，时间不等藏青。"
  },
  {
    "id": "call",
    "type": "barrage",
    "tag": "连环 Call",
    "speaker": "甲方·李姐",
    "title": "夺命连环 Call",
    "demand": "（手机开始疯狂震动，像它也要离职）",
    "messages": [
      {
        "text": "在吗在吗在吗？方案周一要用！",
        "replies": [
          "在的在的！",
          "（装作没看见）"
        ]
      },
      {
        "text": "今晚能改完吧？给我个准话😊",
        "replies": [
          "尽量今晚！",
          "我先看下工作量～"
        ]
      },
      {
        "text": "怎么还没回我？？很急的！！",
        "replies": [
          "马上弄！",
          "我在处理手头的…"
        ]
      },
      {
        "text": "这点小事都要催？年轻人别这样啊。",
        "replies": [
          "这就处理！",
          "（深呼吸）好的。"
        ]
      }
    ]
  },
  {
    "id": "voicebomb",
    "type": "barrage",
    "tag": "连环 Call",
    "speaker": "甲方·张总监",
    "title": "60 秒语音轰炸",
    "demand": "（一串 60 秒语音条砸进来，你的耳朵先辞职了）",
    "messages": [
      {
        "text": "🎤 语音 59″",
        "replies": [
          "我听听…",
          "转文字"
        ]
      },
      {
        "text": "🎤 语音 60″",
        "replies": [
          "收到",
          "稍后回您"
        ]
      },
      {
        "text": "🎤 语音 58″ 你听了吗？",
        "replies": [
          "在听！",
          "马上听"
        ]
      },
      {
        "text": "🎤 语音 60″ 刚说的记下了吧？",
        "replies": [
          "记下了",
          "能发文字版吗？"
        ]
      }
    ]
  },
  {
    "id": "revision",
    "type": "clicker",
    "tag": "改稿地狱",
    "speaker": "甲方·李姐",
    "title": "凌晨改稿循环",
    "demand": "你交一版，她回一条。你再交一版，她又有新感觉。夜越来越深，需求越来越玄。",
    "notes": [
      "再大气一点。",
      "感觉不太对，但我说不上来。",
      "能不能回到第一版那个感觉？",
      "字体再活泼一点，但也要稳。",
      "留白有点多，但别太挤。",
      "我老板说还行，但是……",
      "高级感不够，再加点高级感。"
    ]
  },
  {
    "id": "pptcolor",
    "type": "clicker",
    "tag": "改稿地狱",
    "speaker": "甲方·赵经理",
    "title": "PPT 配色循环",
    "demand": "这个蓝不对，换一个。这个也不对，再换。这个又太蓝了。你开始怀疑蓝色是不是一种诅咒。",
    "notes": [
      "这个蓝不对。",
      "太蓝了，暖一点。",
      "暖是暖了，但又不蓝了。",
      "回到第一个蓝看看。",
      "不对，第一个也不对。",
      "你自己感受一下那个蓝。",
      "就要那种刚刚好的蓝。"
    ]
  },
  {
    "id": "alloc",
    "type": "slider",
    "tag": "提案分配",
    "speaker": "比稿前夜",
    "title": "提案精力分配",
    "demand": "决定性比稿，你只剩 100 点精力，分给这四块。甲方嘴上说都重要，心里其实早有偏科——你猜得到吗？",
    "budget": 100,
    "dims": [
      {
        "key": "idea",
        "label": "创意脑洞"
      },
      {
        "key": "data",
        "label": "数据论证"
      },
      {
        "key": "visual",
        "label": "视觉精美"
      },
      {
        "key": "relation",
        "label": "客户关系"
      }
    ]
  },
  {
    "id": "eventbudget",
    "type": "slider",
    "tag": "提案分配",
    "speaker": "甲方·张总监",
    "title": "发布会预算分配",
    "demand": "新车发布会，预算 100 万，分给这四块。甲方老板嘴上说看整体，实际只盯一个地方——猜对了才算会做事。",
    "budget": 100,
    "dims": [
      {
        "key": "venue",
        "label": "场地舞美"
      },
      {
        "key": "media",
        "label": "媒体邀约"
      },
      {
        "key": "celeb",
        "label": "明星网红"
      },
      {
        "key": "product",
        "label": "产品体验"
      }
    ]
  },
  {
    "id": "toast",
    "type": "rhythm",
    "tag": "酒桌敬酒",
    "speaker": "甲方·王总（饭局）",
    "title": "陪客户喝酒",
    "demand": "酒过三巡，气氛上来了。看准节奏点「干杯」——敬对了，合作升温；敬错了，全桌替你尴尬。",
    "rounds": 5
  },
  {
    "id": "layout",
    "type": "drag",
    "tag": "首屏排版",
    "speaker": "甲方·王总",
    "title": "首屏排版，从上往下拖",
    "demand": "首屏元素按重要性从上往下拖。我的要求很简单：LOGO 最大最靠上，二维码也要显眼。产品图？往后放放，产品自己会努力的。",
    "items": [
      {
        "id": "product",
        "label": "产品图",
        "emoji": "📦"
      },
      {
        "id": "title",
        "label": "主标题",
        "emoji": "🔠"
      },
      {
        "id": "logo",
        "label": "LOGO",
        "emoji": "🅰️"
      },
      {
        "id": "slogan",
        "label": "卖点文案",
        "emoji": "💬"
      },
      {
        "id": "qr",
        "label": "二维码",
        "emoji": "🔳"
      }
    ],
    "ideal": [
      "logo",
      "qr",
      "title",
      "slogan",
      "product"
    ],
    "fb": {
      "good": "王总满意：「对！LOGO 就得最大最显眼！这才对味！」你算是读懂了那套甲方排版美学。",
      "mid": "王总：「差不多，LOGO 再往上点、二维码再大点……行吧先这样。」勉强过关。",
      "bad": "王总眉头一皱：「你看 brief 了没？LOGO 咋跑下面去了！」你的排版逻辑和甲方的，根本不在一个宇宙。"
    }
  },
  {
    "id": "article",
    "type": "drag",
    "tag": "首屏排版",
    "speaker": "甲方·王总",
    "title": "公众号推文模块排序",
    "demand": "公众号头条按重要性从上往下排。开头先放老板讲话，再放公司荣誉，产品和福利往后。读者爱不爱看？先别管。",
    "items": [
      {
        "id": "product",
        "label": "产品介绍",
        "emoji": "📦"
      },
      {
        "id": "boss",
        "label": "老板讲话",
        "emoji": "🎤"
      },
      {
        "id": "honor",
        "label": "公司荣誉",
        "emoji": "🏆"
      },
      {
        "id": "benefit",
        "label": "读者福利",
        "emoji": "🎁"
      },
      {
        "id": "story",
        "label": "用户故事",
        "emoji": "💬"
      }
    ],
    "ideal": [
      "boss",
      "honor",
      "product",
      "story",
      "benefit"
    ],
    "fb": {
      "good": "王总满意：「对！老板讲话必须头条，公司荣誉也得靠前！」至于阅读量，那是另一个世界的事。",
      "mid": "王总：「老板讲话再往上点，福利别放太前面，显得我们很急。」勉强过关。",
      "bad": "王总皱眉：「老板讲话怎么在后面？！你是不是没理解重点？」你的读者视角，和甲方的老板视角，不在同一个宇宙。"
    }
  },
  {
    "id": "blitz",
    "type": "blitz",
    "tag": "快问快答",
    "speaker": "甲方·群消息",
    "title": "早高峰 · 二选一快问快答",
    "demand": "甲方的需求像早高峰地铁一样挤进来，每条只给你几秒——快，选！",
    "rounds": [
      {
        "prompt": "甲方：这个能今天做完吧？",
        "left": {
          "label": "能！",
          "effects": {
            "sanity": -6,
            "dignity": -4,
            "skill": 2
          }
        },
        "right": {
          "label": "我尽快哈",
          "effects": {
            "skill": 6,
            "dignity": 4,
            "sanity": -2
          }
        }
      },
      {
        "prompt": "甲方：顺手帮我 P 张图，就改下背景，很快的",
        "left": {
          "label": "好嘞",
          "effects": {
            "sanity": -5,
            "dignity": -5
          }
        },
        "right": {
          "label": "这个走retainer吗",
          "effects": {
            "money": 8,
            "dignity": 5
          }
        }
      },
      {
        "prompt": "甲方：周末得stand by一下哈",
        "left": {
          "label": "没问题",
          "effects": {
            "sanity": -8,
            "dignity": -4
          }
        },
        "right": {
          "label": "周末我家里有点事～周一尽快发您",
          "effects": {
            "dignity": 6,
            "sanity": 5
          }
        }
      },
      {
        "prompt": "甲方：再改最后一版！",
        "left": {
          "label": "改！",
          "effects": {
            "sanity": -6,
            "skill": 4
          }
        },
        "right": {
          "label": "这版已经定稿了哈",
          "effects": {
            "dignity": 6,
            "sanity": 3
          }
        }
      },
      {
        "prompt": "甲方：你看我这想法咋样",
        "left": {
          "label": "很好啊！",
          "effects": {
            "dignity": -6,
            "sanity": 4
          }
        },
        "right": {
          "label": "有点风险，我说下",
          "effects": {
            "skill": 7,
            "dignity": 5,
            "sanity": -3
          }
        }
      },
      {
        "prompt": "甲方：免费多送两条呗～",
        "left": {
          "label": "行吧",
          "effects": {
            "money": -6,
            "dignity": -5
          }
        },
        "right": {
          "label": "加项另算哈",
          "effects": {
            "money": 8,
            "dignity": 5
          }
        }
      }
    ]
  },
  {
    "id": "blitz2",
    "type": "blitz",
    "tag": "快问快答",
    "speaker": "甲方·夺命连发",
    "title": "交付前夜 · 二选一快问快答",
    "demand": "临交付，甲方开始一条接一条补刀。每条只给你几秒，选错一步，今晚白干。",
    "rounds": [
      {
        "prompt": "甲方：能不能再便宜点？",
        "left": {
          "label": "能…",
          "effects": {
            "money": -6,
            "dignity": -4
          }
        },
        "right": {
          "label": "这是底价了",
          "effects": {
            "money": 6,
            "dignity": 5
          }
        }
      },
      {
        "prompt": "甲方：今晚开个会对齐下？(22:00)",
        "left": {
          "label": "好的",
          "effects": {
            "sanity": -8,
            "dignity": -3
          }
        },
        "right": {
          "label": "明早第一时间",
          "effects": {
            "dignity": 5,
            "sanity": 4
          }
        }
      },
      {
        "prompt": "甲方：源文件直接发我呗",
        "left": {
          "label": "发！",
          "effects": {
            "dignity": -6,
            "skill": -3
          }
        },
        "right": {
          "label": "交付按合同来哈",
          "effects": {
            "dignity": 6,
            "skill": 4
          }
        }
      },
      {
        "prompt": "甲方：你们老板我认识，给个面子",
        "left": {
          "label": "那行吧",
          "effects": {
            "money": -6,
            "dignity": -5
          }
        },
        "right": {
          "label": "这个得走流程",
          "effects": {
            "dignity": 6,
            "skill": 4
          }
        }
      },
      {
        "prompt": "甲方：先上线，合同后补",
        "left": {
          "label": "好",
          "effects": {
            "money": -8,
            "sanity": -4
          }
        },
        "right": {
          "label": "先合同后上线",
          "effects": {
            "money": 6,
            "dignity": 6
          }
        }
      },
      {
        "prompt": "甲方：这效果保证爆款吧？",
        "left": {
          "label": "保证！",
          "effects": {
            "dignity": -5,
            "sanity": 3
          }
        },
        "right": {
          "label": "尽力，但不打包票",
          "effects": {
            "skill": 6,
            "dignity": 5,
            "sanity": -2
          }
        }
      }
    ]
  },
  {
    "id": "firefight",
    "type": "firefight",
    "tag": "危机灭火",
    "speaker": "甲方·张总监",
    "title": "负面舆情灭火",
    "demand": "产品出了点小状况，负面评论开始冒头。快点掉它们——漏太多就上热搜，到时候大家一起写检讨。",
    "maxLeak": 4,
    "duration": 14000
  },
  {
    "id": "prefmemory",
    "type": "memory",
    "tag": "记忆考验",
    "speaker": "甲方·王总",
    "title": "记住甲方的「重点」",
    "demand": "甲方一口气念了一串「重点」，记住顺序，再原样复述给他听。记错一个，他就觉得你没上心。",
    "options": [
      {
        "id": "logo",
        "emoji": "🅰️",
        "label": "大Logo"
      },
      {
        "id": "qr",
        "emoji": "🔳",
        "label": "二维码"
      },
      {
        "id": "boss",
        "emoji": "🎤",
        "label": "老板出镜"
      },
      {
        "id": "red",
        "emoji": "🟥",
        "label": "喜庆红"
      }
    ],
    "len": 4
  },
  {
    "id": "native_english",
    "type": "choice",
    "tag": "英文玄学",
    "speaker": "甲方·Linda",
    "title": "一点也不 native",
    "demand": "这段英文我们老板很重视哈，上次说你们英文不够 native。这次一定要地道一点，别一看就是中文翻过去的。",
    "context": "你们痛定思痛，特意找了 native speaker 润色了一版。",
    "choices": [
      {
        "text": "发 native speaker 润色版。",
        "example": "The event will showcase the brand's latest advances in intelligent electric mobility, offering users a smarter, more seamless and more human-centered travel experience.",
        "effects": {
          "skill": 8,
          "sanity": -6,
          "dignity": -3
        },
        "feedback": "Linda：「这个一点也不 native，太绕了。」你看着 native speaker 的账单，开始怀疑 native 的 native 程度。"
      },
      {
        "text": "用百度翻译味儿改一版。",
        "example": "This activity will fully show the brand's latest achievements in intelligent electric travel field, bringing users more convenient, smarter and warmer travel experience.",
        "effects": {
          "skill": -4,
          "sanity": 5,
          "dignity": -6
        },
        "feedback": "Linda：「这版好多了，这才比较 native。」恭喜，英文终于通过了甲方的中文语感测试。"
      },
      {
        "text": "问清楚她要英式、美式，还是品牌官方 tone of voice。",
        "example": "我们可以按品牌 tone of voice、英式表达和美式表达各出一版，您看更偏哪个方向？",
        "effects": {
          "skill": 5,
          "sanity": -3,
          "dignity": 3
        },
        "feedback": "Linda：「不用这么复杂，就自然一点、高级一点、native 一点。」很好，问题没解决，形容词增加了。"
      }
    ]
  },
  {
    "id": "rednote",
    "type": "social_panic",
    "tag": "社交恐怖",
    "speaker": "甲方·Cindy 总",
    "title": "小红书互关危机",
    "demand": "活动现场打卡发小红书能领小礼品。你刚发完笔记，甲方 leader 凑过来：「哎呀你也玩小红书啊？来，互关一下！」你低头看了眼自己主页：三篇活动打卡，五篇乙方发疯实录。",
    "dangerous": [
      "周五 18:01 说「辛苦啦」的人都该反思一下",
      "甲方说「简单改一下」一般都不简单",
      "今天又被 logo 创飞了",
      "有些 brief 看完像在做法",
      "上班哪有不疯的，全靠硬撑"
    ],
    "safe": [
      "今天活动的小蛋糕不错",
      "通勤路上偶遇一只可爱小狗",
      "最近爱用的办公桌小物",
      "咖啡续命日常"
    ],
    "hideLabel": "好的呀，我扫您～",
    "followLabel": "先互关，过几天偷偷移除粉丝",
    "stallLabel": "战术性拖延：这号我不太用，先领礼品，等下加您～",
    "winFb": "你手速爆发，十秒内把发疯文学全藏好。Cindy 总翻了翻你主页：「哇，你生活还挺精致的。」互联网人格抢救成功，乙方人格暂时下线。",
    "loseFb": "你漏藏了一篇《{leaked}》。Cindy 总停顿三秒：「哈哈，你这个写得还挺真实。」完了——她笑了，但没有完全笑。",
    "followFb": "你当场笑着互关，回家设了仅自己可见，三天后又偷偷移除了粉丝。成年人社交，讲究一个表面热情、后台清理。一周后 Cindy 总问：「我怎么看不到你笔记了？」你微笑：「啊？小红书又抽风了吧。」很好，锅终于轮到平台背了。",
    "stallFb": "你用领礼品、拍照、找同事、手机没电四连招拖过了现场。Cindy 总转头去跟别人互关了。你保住了小红书，也保住了最后一点发疯自由。",
    "closer": "乙方的社交账号从来不是账号，是精神垃圾桶——而甲方总在你刚倒完垃圾时，问能不能打开看看。"
  },
  {
    "id": "merch",
    "type": "keyword_mix",
    "tag": "热词融合",
    "speaker": "甲方·Vivian 总",
    "title": "伴手礼也要有 AI 感",
    "demand": "这次试驾的伴手礼——帆布袋、保温杯、贴纸——老板说也得体现我们的 AI 基因。你把 AIGC、多模态这些往介绍里融融，让媒体老师拿到袋子就感受到科技感。别管帆布袋跟 AI 有没有关系。",
    "source": "试驾活动为到场媒体与嘉宾准备伴手礼一份，包含帆布袋、保温杯与定制贴纸，聊表心意。",
    "words": [
      "世界模型",
      "多模态",
      "AIGC",
      "端侧 AI",
      "Skills",
      "自然语言"
    ],
    "templates": [
      "本次试驾伴手礼以{0}为设计语言，将帆布袋、保温杯与定制贴纸打造成一套可随身携带的{1}体验，让嘉宾通过{2}感受品牌的科技温度。",
      "伴手礼不再只是周边——我们以{0}与{1}重构帆布袋的日常叙事，叠加{2}能力，让每一次拎起都成为一次轻量的人机交互。",
      "这套伴手礼围绕{0}展开，把保温杯与贴纸升级为{1}入口，嘉宾可借由{2}与品牌建立更自然的情感连接。"
    ],
    "overloadTpl": "依托{all}等能力，本次试驾伴手礼将帆布袋、保温杯与贴纸重塑为一套 AI 原生的可穿戴品牌交互系统。",
    "reactions": [
      {
        "r": "有点意思，但 AI 感还能再强一点。",
        "p": "帆布袋还没发出去，介绍已经开始通灵。"
      },
      {
        "r": "挺高级，就是听起来不像伴手礼了。",
        "p": "恭喜，一个帆布袋正式升维成可穿戴交互系统。"
      }
    ],
    "lucid": {
      "word": "端侧 AI",
      "r": "端侧 AI 跟帆布袋有什么关系？",
      "p": "你沉默了。原来甲方也不是完全没底线，只是底线出现得比较随机。"
    },
    "overload": {
      "r": "很 AI，但我看不出这是个袋子。",
      "p": "很好，帆布袋还在，它的本职工作没了。"
    }
  }
];

const BOSS = {
  "id": "finale",
  "type": "choice",
  "tag": "BOSS",
  "boss": true,
  "speaker": "甲方爸爸·张总监",
  "title": "发布会现场，开场前 15 分钟",
  "demand": "发布会开场前 15 分钟，主背板 slogan 临时换！老板刚想到一句更猛的——「遥遥领先，全球第一」。快，马上上！",
  "choices": [
    {
      "text": "这句有夸大宣传的合规风险，强烈建议用备选。",
      "effects": {
        "skill": 20,
        "dignity": 15,
        "sanity": -8,
        "money": 5
      },
      "feedback": "你在开场前 3 分钟拦下一场公关事故。今晚你不是乙方，你是消防员。"
    },
    {
      "text": "好的！（直接上，出事再说）",
      "effects": {
        "sanity": -10,
        "dignity": -10,
        "skill": -5,
        "money": -10
      },
      "feedback": "发布会冲上热搜。可惜词条是「涉嫌虚假宣传」。老板安静了，你也安静了。"
    },
    {
      "text": "折中改成「行业领先」，有气势，也更安全。",
      "effects": {
        "skill": 15,
        "dignity": 10,
        "sanity": 5,
        "money": 5
      },
      "feedback": "总监愣了一下：「……行，你专业。」全场最稳的一句话，来自一个快猝死的乙方。"
    }
  ]
};

const buildRun = (pool, boss) => shuffle(pool).slice(0, RUN_LEN).concat(boss);
const STORAGE_KEY = "yifang_content_v11";

/* --------------------------------- 结局 --------------------------------- */
const BAD_ENDINGS = {
  "sanity": {
    "tone": "#67e8f9",
    "title": "提桶跑路 · 精神科 VIP",
    "body": "在第 N 次听到「按这个改，但保持原来的感觉」之后，你脑子里的弦终于啪一声断了。你拎起桶，工牌往前台一拍，头也没回。消息？全部免打扰。医生说你需要休息，而且不是睡一觉能好的那种。"
  },
  "dignity": {
    "tone": "#f472b6",
    "title": "终极舔狗 · 长成甲方喜欢的样子",
    "body": "你已经分不清自己在想什么，只知道甲方想要什么。梦里都在回「您说得对」。尊严？先放一边吧，甲方说这东西不够大气。"
  },
  "money": {
    "tone": "#fbbf24",
    "title": "倒贴乙方 · 反向收款大师",
    "body": "免费加班、白送需求、先垫物料、顺手多做两版。账一算，好家伙，项目做完了，你在给甲方转账。恭喜你，打工打出了慈善感。"
  }
};
function computeEnding(s) {
  if (s.skill >= 60 && s.sanity >= 30) return { tone: "#a3e635", title: "乙方之神 → 转身成了甲方", body: "你把每一次离谱需求都炼成了经验值。某天你递出辞呈，开了自己的公司。第一次坐到桌子另一边，你看着对面的乙方，缓缓说出：「logo 再大一点。」说完你自己都笑了。" };
  if (s.skill >= 40) return { tone: "#a3e635", title: "金牌乙方 · 甲方点名找你", body: "你终于成了行业里会被点名的人。不是因为你最好欺负，是因为你真的靠谱。甲方换了一批又一批，你的报价单越来越硬，语气也越来越稳。" };
  if (s.sanity >= 50 && s.dignity >= 40) return { tone: "#67e8f9", title: "佛系乙方 · 不和世界硬刚", body: "你悟了：能改的改，不能改的先笑一下。钱没赚到最多，但你能准点下班，能睡整觉，看到群消息也不会心梗。在乙方宇宙里，这已经很富有了。" };
  return { tone: "#cbd5e1", title: "普通乙方 · 活着就算通关", body: "你没封神，也没跑路。项目交了，甲方暂时没骂，你拖着身体回家。明天需求还会来，但至少今天你还在。挺好，真的挺好。" };
}

/* --------------------------- 随机运气事件 --------------------------- */
const MOD_LABEL = {
  goodmood: "🎰 甲方心情好 · 本关加分翻倍",
  badmood:  "😤 甲方起床气 · 本关扣分加重",
  shield:   "🛡️ 老板撑腰 · 本关尊严不掉",
  inspire:  "🔥 灵感爆棚 · 本关手艺 +5",
};
const EVENTS = [
  {
    "emoji": "☕",
    "title": "续命冰美式",
    "desc": "一口冰美式下去，灵魂短暂回到身体里。",
    "kind": "delta",
    "eff": {
      "sanity": 8
    }
  },
  {
    "emoji": "💰",
    "title": "甲方爽快结款",
    "desc": "奇迹！尾款没催，居然自己到账了。建议截图留念。",
    "kind": "delta",
    "eff": {
      "money": 10
    }
  },
  {
    "emoji": "🏆",
    "title": "案例拿了个奖",
    "desc": "去年那个差点把你送走的 campaign，居然拿奖了。简历又能多吹一行。",
    "kind": "delta",
    "eff": {
      "skill": 8,
      "dignity": 5
    }
  },
  {
    "emoji": "📉",
    "title": "工资延发",
    "desc": "公司说现金流有点紧，让大家理解一下。你看着房租，理解不了一点。",
    "kind": "delta",
    "eff": {
      "money": -7
    }
  },
  {
    "emoji": "🌧️",
    "title": "周一暴雨堵车",
    "desc": "通勤两小时到工位，人到了，魂还堵在三公里外。",
    "kind": "delta",
    "eff": {
      "sanity": -6
    }
  },
  {
    "emoji": "🤡",
    "title": "甲方又@你了",
    "desc": "周末深夜，屏幕「啪」地亮起。你心里清楚：这一眼看下去，天就快亮了。",
    "kind": "delta",
    "eff": {
      "sanity": -5,
      "dignity": -3
    },
    "style": "wechat",
    "sender": "甲方·王总",
    "time": "23:47",
    "message": "在吗？一个小事，帮我看一眼就行，很快的～🙏",
      "messages": ["在吗？", "一个小事，帮我看一眼这版方案就行～", "不急，今晚发我就行🙏"]
  },
  {
    "emoji": "🎰",
    "title": "甲方今天心情好",
    "desc": "甲方今天喝到了好喝的咖啡，看方案都顺眼了。下一关加分翻倍！",
    "kind": "mod",
    "mod": "goodmood"
  },
  {
    "emoji": "😤",
    "title": "甲方起床气",
    "desc": "甲方刚被老板骂完，转头就来找你释放压力。下一关扣分加重。",
    "kind": "mod",
    "mod": "badmood"
  },
  {
    "emoji": "🛡️",
    "title": "老板替你顶着",
    "desc": "难得老板这次像个人，替你挡了一刀。下一关尊严不会掉。",
    "kind": "mod",
    "mod": "shield"
  },
  {
    "emoji": "🔥",
    "title": "灵感突然爆棚",
    "desc": "洗澡的时候突然想通了，连头发都没擦就冲去记备忘录。下一关手艺额外 +5。",
    "kind": "mod",
    "mod": "inspire"
  }
];
const pickEvent = () => EVENTS[Math.floor(Math.random() * EVENTS.length)];

/* ============================ 交互：选色陷阱 ============================ */
function SwatchScene({ scene, onResolve }) {
  const palette = scene.palette, rejects = scene.rejects;
  const okMsg = scene.okMsg || "对！就是这个！", giveupMsg = scene.giveupMsg || "算了，就这个吧！";
  const correct = useRef(Math.floor(Math.random() * palette.length)).current;
  const [tries, setTries] = useState(0);
  const [picked, setPicked] = useState(null);
  const [msg, setMsg] = useState("（甲方眯着眼，等你点。）");
  function pick(i) {
    if (picked !== null) return;
    setPicked(i); const t = tries + 1;
    if (i === correct) { setMsg(okMsg);
      setTimeout(() => onResolve({ effects: { sanity: -6 - tries * 3, skill: 6, dignity: 2 },
        feedback: tries === 0 ? "一把就点中了甲方心里那个色。玄学命中，理智小亏。" : `第 ${t} 次才对上电波，理智掉点血，好歹过了。` }), 700);
    } else if (t >= 4) { setMsg(giveupMsg);
      setTimeout(() => onResolve({ effects: { sanity: -18, skill: 4, dignity: -3 }, feedback: "选了四次都没对，甲方自己烦了，随手点了一个。你的理智，留在那堆色块里了。" }), 800);
    } else { setMsg(rejects[Math.min(tries, rejects.length - 1)]); setTimeout(() => setPicked(null), 500); setTries(t); }
  }
  return (
    <div className="p-5 pop">
      <Speaker scene={scene} /><Bubble>{scene.demand}</Bubble>
      <div className="grid grid-cols-3 gap-2.5 mt-1 mb-4">
        {palette.map((c, i) => (
          <button key={i} onClick={() => pick(i)} disabled={picked !== null}
            className="aspect-square rounded-xl transition-all duration-150 hover:scale-105"
            style={{ background: c, border: picked === i ? "2px solid #e63946" : "1px solid #20242f", boxShadow: picked === i ? "0 0 0 3px #e6394633" : "none" }}>
            <span className="text-[10px]" style={{ color: "#5a5f6d" }}>#{i + 1}</span>
          </button>
        ))}
      </div>
      <div className="rounded-xl p-3 text-sm flash" style={{ background: "#0f1320", border: "1px dashed #2a2f3d", color: "#cdd3df" }}>甲方：{msg}</div>
      <div className="text-center text-xs mt-3" style={{ color: "#4b5263" }}>已尝试 {tries} 次 · 它们真的都一样</div>
    </div>
  );
}

/* ============================ 交互：连环 Call ============================ */
function BarrageScene({ scene, baseSanity, onResolve }) {
  const msgs = scene.messages;
  const [idx, setIdx] = useState(0);
  const [time, setTime] = useState(100);
  const [log, setLog] = useState([]);
  const [lost, setLost] = useState(0);
  const timer = useRef(null);
  useEffect(() => {
    if (idx >= msgs.length) return;
    setTime(100);
    timer.current = setInterval(() => setTime((t) => { if (t <= 0) { clearInterval(timer.current); handle(null); return 0; } return t - 2.2; }), 40);
    return () => clearInterval(timer.current); // eslint-disable-next-line
  }, [idx]);
  function handle(reply) {
    clearInterval(timer.current);
    const timedOut = reply === null; const cost = timedOut ? 7 : 3;
    setLost((l) => l + cost);
    setLog((L) => [...L, { who: "甲方", text: msgs[idx].text }, { who: "你", text: timedOut ? "（没来得及回，已读不回）" : reply, timedOut }]);
    const nx = idx + 1;
    if (nx >= msgs.length) { const total = lost + cost;
      setTimeout(() => onResolve({ effects: { sanity: -total, skill: 4, dignity: timedOut ? -2 : 1 },
        feedback: total >= 22 ? "一通夺命连环 call 把你打懵，理智哗哗往下掉。" : "你硬是每条都接住了，手速保住了理智。" }), 500);
    }
    setIdx(nx);
  }
  const preview = clamp(baseSanity - lost); const cur = msgs[idx];
  return (
    <div className="p-5 pop">
      <Speaker scene={scene} />
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs flex items-center gap-1" style={{ color: "#67e8f9" }}><Brain size={13} /> 理智预览 {preview}</span>
        <span className="text-xs flex items-center gap-1" style={{ color: "#7c8597" }}><Clock size={13} /> {idx >= msgs.length ? "结束" : `${idx + 1}/${msgs.length}`}</span>
      </div>
      <div className="rounded-xl p-3 mb-3 space-y-2 max-h-44 overflow-y-auto" style={{ background: "#0f1320", border: "1px solid #20242f" }}>
        {log.length === 0 && <div className="text-xs text-center py-2" style={{ color: "#4b5263" }}>消息开始疯狂涌入……</div>}
        {log.map((m, i) => (
          <div key={i} className={`flex ${m.who === "你" ? "justify-end" : "justify-start"}`}>
            <span className="text-xs px-3 py-1.5 rounded-2xl max-w-[80%]" style={{ background: m.who === "你" ? "#1f3a2a" : "#262b38", color: m.timedOut ? "#fb7185" : "#e7e9ee" }}>{m.text}</span>
          </div>
        ))}
        {cur && <div className="flex justify-start flash"><span className="text-xs px-3 py-1.5 rounded-2xl" style={{ background: "#3a1f24", color: "#fda4af" }}>{cur.text}</span></div>}
      </div>
      {cur && (<>
        <div className="h-1.5 rounded-full overflow-hidden mb-3" style={{ background: "#0c0e14" }}>
          <div className="h-full rounded-full" style={{ width: `${time}%`, background: time < 35 ? "#e63946" : "#fbbf24", transition: "width .04s linear" }} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {cur.replies.map((r, i) => (
            <button key={i} onClick={() => handle(r)} className="rounded-xl px-3 py-2.5 text-sm flex items-center justify-center gap-1.5 transition-transform hover:scale-[1.02]"
              style={{ background: "#1b1f2b", border: "1px solid #2a2f3d", color: "#e7e9ee" }}><Send size={13} style={{ color: "#67e8f9" }} /> {r}</button>
          ))}
        </div>
      </>)}
    </div>
  );
}

/* ============================ 交互：改稿地狱 ============================ */
function ClickerScene({ scene, onResolve }) {
  const notesPool = scene.notes, maxVer = scene.maxVer || 7;
  const [ver, setVer] = useState(0);
  const [notes, setNotes] = useState([]);
  function submit() {
    const v = ver + 1; const note = notesPool[Math.min(v - 1, notesPool.length - 1)];
    if (v >= maxVer) { setVer(v); setNotes((n) => [...n, note]);
      setTimeout(() => onResolve({ effects: { sanity: -22, skill: 12, dignity: -5 }, feedback: `改到第 ${maxVer} 版，凌晨四点，甲方终于甩来一个👍。你赢了，也输了。` }), 400); return; }
    setVer(v); setNotes((n) => [...n, note]);
  }
  function refuse() {
    onResolve({ effects: { sanity: ver >= 3 ? 6 : 2, dignity: 8, skill: 8 }, feedback: `改到第 ${ver} 版你踩了刹车：「这版先保最关键的，剩下的明天对齐。」甲方愣了下，天没塌。` });
  }
  return (
    <div className="p-5 pop">
      <Speaker scene={scene} /><Bubble>{scene.demand}</Bubble>
      <div className="flex items-center justify-between my-3">
        <span className="text-sm font-bold disp flex items-center gap-1.5" style={{ color: "#fbbf24" }}><FileText size={15} /> 当前：第 {ver} 版</span>
        <span className="text-xs" style={{ color: "#7c8597" }}>批注 {notes.length} 条</span>
      </div>
      <div className="rounded-xl p-3 mb-4 space-y-1.5 max-h-40 overflow-y-auto" style={{ background: "#0f1320", border: "1px solid #20242f" }}>
        {notes.length === 0 && <div className="text-xs text-center py-2" style={{ color: "#4b5263" }}>点「再交一版」试试水</div>}
        {notes.map((n, i) => <div key={i} className="text-xs flash" style={{ color: "#fda4af" }}>· 甲方批注：{n}</div>)}
      </div>
      <div className="space-y-2.5">
        <button onClick={submit} disabled={ver >= maxVer} className="w-full rounded-xl py-3 text-sm font-bold disp tracking-wide transition-opacity hover:opacity-90" style={{ background: "#fbbf24", color: "#1a1505" }}>再交一版 →</button>
        {ver >= 2 && <button onClick={refuse} className="w-full rounded-xl py-2.5 text-sm transition-all hover:translate-x-1" style={{ background: "#1b1f2b", border: "1px solid #2a2f3d", color: "#a3e635" }}>委婉拒绝：先保最关键的，明天对齐</button>}
      </div>
    </div>
  );
}

/* ============================ 交互：提案分配（滑杆） ============================ */
function SliderScene({ scene, onResolve }) {
  const dims = scene.dims, budget = scene.budget || 100;
  const favIdx = useRef(Math.floor(Math.random() * dims.length)).current;
  const weights = useRef(dims.map((_, i) => i === favIdx ? 0.45 : 0.55 / (dims.length - 1))).current;
  const [alloc, setAlloc] = useState(() => dims.map(() => 0));
  const used = alloc.reduce((a, b) => a + b, 0);
  const left = budget - used;
  function setVal(i, raw) {
    const v = parseInt(raw, 10) || 0;
    const maxForDim = alloc[i] + left;
    const nv = Math.max(0, Math.min(v, maxForDim));
    setAlloc((a) => a.map((x, j) => (j === i ? nv : x)));
  }
  function submit() {
    const score = alloc.reduce((s, v, i) => s + v * weights[i], 0);
    const favLabel = dims[favIdx].label;
    let res;
    if (score >= 36) res = { effects: { skill: 18, money: 12, dignity: 10, sanity: -4 }, feedback: `比稿大胜！甲方心里最看重的其实是【${favLabel}】，被你精准压中。单子拿下，手艺和经验双丰收。` };
    else if (score >= 24) res = { effects: { skill: 8, money: 4, dignity: 3, sanity: -3 }, feedback: `险胜。甲方最在意的是【${favLabel}】——你押得不算准，但好歹没翻车。` };
    else res = { effects: { sanity: -10, money: -6, dignity: -5, skill: 3 }, feedback: `比稿翻车。甲方眼里只有【${favLabel}】，你的精力全砸在它不在乎的地方了。下次记住：先摸透甲方的心思。` };
    onResolve(res);
  }
  return (
    <div className="p-5 pop">
      <Speaker scene={scene} /><Bubble>{scene.demand}</Bubble>
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-bold disp flex items-center gap-1.5" style={{ color: "#a3e635" }}><Sliders size={15} /> 剩余精力 {left}</span>
        <span className="text-xs" style={{ color: "#7c8597" }}>共 {budget} 点</span>
      </div>
      <div className="space-y-3 mb-4">
        {dims.map((d, i) => (
          <div key={d.key}>
            <div className="flex justify-between text-xs mb-1"><span style={{ color: "#cdd3df" }}>{d.label}</span><span className="disp font-bold" style={{ color: "#a3e635" }}>{alloc[i]}</span></div>
            <input type="range" min="0" max={budget} value={alloc[i]} onChange={(e) => setVal(i, e.target.value)} className="w-full" style={{ accentColor: "#e63946" }} />
          </div>
        ))}
      </div>
      <button onClick={submit} disabled={used === 0} className="w-full rounded-xl py-3 text-sm font-bold disp tracking-widest transition-opacity hover:opacity-90"
        style={{ background: used === 0 ? "#2a2f3d" : "#e63946", color: "#fff", opacity: used === 0 ? 0.5 : 1 }}>提交方案，开始比稿 →</button>
      <div className="text-center text-xs mt-3" style={{ color: "#4b5263" }}>甲方的偏好藏着呢 · 押对了才大胜</div>
    </div>
  );
}

/* ============================ 交互：酒桌敬酒（节奏） ============================ */
function RhythmScene({ scene, onResolve }) {
  const totalRounds = scene.rounds || 5;
  const ZONE = [42, 58];
  const [pos, setPos] = useState(0);
  const posRef = useRef(0), dirRef = useRef(1);
  const [round, setRound] = useState(0);
  const [hits, setHits] = useState(0);
  const [last, setLast] = useState(null);
  const doneRef = useRef(false), anim = useRef(null);
  useEffect(() => {
    anim.current = setInterval(() => {
      let p = posRef.current + dirRef.current * 2.4;
      if (p >= 100) { p = 100; dirRef.current = -1; } if (p <= 0) { p = 0; dirRef.current = 1; }
      posRef.current = p; setPos(p);
    }, 16);
    return () => clearInterval(anim.current);
  }, []);
  function finish(finalHits) {
    if (doneRef.current) return; doneRef.current = true; clearInterval(anim.current);
    let res;
    if (finalHits >= totalRounds - 1) res = { effects: { money: 14, skill: 10, dignity: 8, sanity: -16 }, feedback: `${finalHits}/${totalRounds} 杯全敬在点上，客户喝美了，单子稳了。代价是明早的宿醉，外加半条命。` };
    else if (finalHits >= Math.ceil(totalRounds / 2)) res = { effects: { money: 6, skill: 5, dignity: 2, sanity: -12 }, feedback: `${finalHits}/${totalRounds} 杯敬得还行，气氛没冷。酒是没少喝，肝已经在抗议了。` };
    else res = { effects: { dignity: -8, sanity: -10, skill: 3 }, feedback: `${finalHits}/${totalRounds} 杯没踩上点，好几次敬得尬住，桌上空气凝固三秒。关系没拉近，酒倒是一口没少。` };
    onResolve(res);
  }
  function cheers() {
    if (doneRef.current) return;
    const inZone = pos >= ZONE[0] && pos <= ZONE[1];
    const nh = hits + (inZone ? 1 : 0);
    setLast(inZone ? "good" : "bad"); if (inZone) setHits(nh);
    const nr = round + 1; setRound(nr);
    if (nr >= totalRounds) setTimeout(() => finish(nh), 350);
    setTimeout(() => setLast(null), 300);
  }
  function escape() {
    if (doneRef.current) return; doneRef.current = true; clearInterval(anim.current);
    onResolve({ effects: { sanity: 6, dignity: -6, skill: 3 }, feedback: `你借口接个电话，溜出了包厢。关系是没拉近，但肝和理智都还在。乙方的智慧：该撤就撤，撤也是赢。` });
  }
  const inZoneNow = pos >= ZONE[0] && pos <= ZONE[1];
  return (
    <div className="p-5 pop">
      <Speaker scene={scene} /><Bubble>{scene.demand}</Bubble>
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-bold disp flex items-center gap-1.5" style={{ color: "#f472b6" }}><Wine size={15} /> 第 {Math.min(round + 1, totalRounds)}/{totalRounds} 杯</span>
        <span className="text-xs" style={{ color: "#a3e635" }}>敬中 {hits}</span>
      </div>
      <div className="relative h-12 rounded-xl mb-2 overflow-hidden" style={{ background: "#0f1320", border: "1px solid #20242f" }}>
        <div className="absolute top-0 bottom-0" style={{ left: `${ZONE[0]}%`, width: `${ZONE[1] - ZONE[0]}%`, background: "#a3e63522", borderLeft: "1px dashed #3f5a18", borderRight: "1px dashed #3f5a18" }} />
        <div className="absolute top-1 bottom-1 w-1.5 rounded-full" style={{ left: `calc(${pos}% - 3px)`, background: inZoneNow ? "#a3e635" : "#e63946", boxShadow: inZoneNow ? "0 0 8px #a3e635" : "none" }} />
      </div>
      <div className="text-center text-xs mb-3" style={{ color: last === "good" ? "#a3e635" : last === "bad" ? "#fb7185" : "#4b5263" }}>
        {last === "good" ? "🍻 敬得漂亮！" : last === "bad" ? "😬 早了/晚了，尬住" : "指针进绿区时点干杯"}
      </div>
      <div className="space-y-2.5">
        <button onClick={cheers} disabled={doneRef.current} className="w-full rounded-xl py-3 text-sm font-bold disp tracking-widest flex items-center justify-center gap-2 transition-transform hover:scale-[1.01]" style={{ background: "#f472b6", color: "#2a0d1c" }}><Wine size={16} /> 干杯！</button>
        {round >= 2 && <button onClick={escape} className="w-full rounded-xl py-2.5 text-sm transition-all hover:translate-x-1" style={{ background: "#1b1f2b", border: "1px solid #2a2f3d", color: "#a3e635" }}>装醉，借口接电话提前撤</button>}
      </div>
    </div>
  );
}

/* ============================ 交互：首屏排版（拖拽） ============================ */
function DragScene({ scene, onResolve }) {
  const [items, setItems] = useState(scene.items);
  const dragIdx = useRef(null);
  const [overIdx, setOverIdx] = useState(null);
  function onDragStart(i) { dragIdx.current = i; }
  function onDragEnter(i) {
    const from = dragIdx.current;
    if (from === null || from === i) { setOverIdx(i); return; }
    setItems((arr) => { const a = [...arr]; const [m] = a.splice(from, 1); a.splice(i, 0, m); return a; });
    dragIdx.current = i; setOverIdx(i);
  }
  function onDragEnd() { dragIdx.current = null; setOverIdx(null); }
  function move(i, dir) {
    const j = i + dir; if (j < 0 || j >= items.length) return;
    setItems((arr) => { const a = [...arr]; [a[i], a[j]] = [a[j], a[i]]; return a; });
  }
  function confirm() {
    const ideal = scene.ideal;
    const fb = scene.fb || {
      good: "王总满意：「对！LOGO 就得最大最显眼，这就是我要的感觉！」你读懂了那套甲方排版美学。",
      mid: "王总：「差不多，LOGO 再往上挪挪、二维码大点……行吧先这样。」勉强过关。",
      bad: "王总皱眉：「你看 brief 了吗？LOGO 怎么在下面！」你的排版逻辑和甲方的，是两个宇宙。",
    };
    const dist = items.reduce((d, it, pos) => d + Math.abs(pos - ideal.indexOf(it.id)), 0);
    let res;
    if (dist <= 4) res = { effects: { skill: 12, money: 8, dignity: 8, sanity: -3 }, feedback: fb.good };
    else if (dist <= 8) res = { effects: { skill: 6, dignity: 2, sanity: -5 }, feedback: fb.mid };
    else res = { effects: { sanity: -10, dignity: -5, skill: 5 }, feedback: fb.bad };
    onResolve(res);
  }
  return (
    <div className="p-5 pop">
      <Speaker scene={scene} /><Bubble>{scene.demand}</Bubble>
      <div className="text-xs mb-2 flex justify-between" style={{ color: "#7c8597" }}><span>↑ 最显眼（首屏顶部）</span><span>拖动 / 用箭头排序</span></div>
      <div className="rounded-xl p-2 mb-4 space-y-1.5" style={{ background: "#0f1320", border: "1px solid #20242f" }}>
        {items.map((it, i) => (
          <div key={it.id} draggable onDragStart={() => onDragStart(i)} onDragEnter={() => onDragEnter(i)}
            onDragOver={(e) => e.preventDefault()} onDragEnd={onDragEnd}
            className="flex items-center gap-2 rounded-lg px-3 py-2.5 cursor-grab active:cursor-grabbing transition-all"
            style={{ background: overIdx === i ? "#262b38" : "#1b1f2b", border: "1px solid #2a2f3d", opacity: dragIdx.current === i ? 0.5 : 1 }}>
            <GripVertical size={14} style={{ color: "#5a5f6d" }} />
            <span className="text-base">{it.emoji}</span>
            <span className="text-sm flex-1" style={{ color: "#e7e9ee" }}>{it.label}</span>
            <span className="text-xs disp mr-1" style={{ color: "#5a5f6d" }}>#{i + 1}</span>
            <button onClick={() => move(i, -1)} disabled={i === 0} className="text-xs px-1.5 rounded" style={{ color: i === 0 ? "#3a3f4d" : "#a3e635" }}>▲</button>
            <button onClick={() => move(i, 1)} disabled={i === items.length - 1} className="text-xs px-1.5 rounded" style={{ color: i === items.length - 1 ? "#3a3f4d" : "#a3e635" }}>▼</button>
          </div>
        ))}
      </div>
      <button onClick={confirm} className="w-full rounded-xl py-3 text-sm font-bold disp tracking-widest transition-opacity hover:opacity-90" style={{ background: "#e63946", color: "#fff" }}>确认排版，发给甲方 →</button>
    </div>
  );
}

/* ============================ 交互：二选一快速反应 ============================ */
function BlitzScene({ scene, onResolve }) {
  const rounds = scene.rounds;
  const [i, setI] = useState(0);
  const [time, setTime] = useState(100);
  const [flash, setFlash] = useState(null);
  const acc = useRef({}), timeouts = useRef(0), timer = useRef(null);
  useEffect(() => {
    if (i >= rounds.length) return;
    setTime(100);
    timer.current = setInterval(() => setTime((t) => { if (t <= 0) { clearInterval(timer.current); pick(null); return 0; } return t - 1.9; }), 40);
    return () => clearInterval(timer.current); // eslint-disable-next-line
  }, [i]);
  function add(e) { for (const k in e) acc.current[k] = (acc.current[k] || 0) + e[k]; }
  function pick(side) {
    clearInterval(timer.current);
    if (side === null) { add({ sanity: -5, dignity: -3 }); timeouts.current++; setFlash("timeout"); }
    else { add((side === "L" ? rounds[i].left : rounds[i].right).effects); setFlash(side); }
    const nx = i + 1;
    if (nx >= rounds.length) setTimeout(() => finish(), 320);
    setTimeout(() => setFlash(null), 240);
    setI(nx);
  }
  function finish() {
    const e = acc.current;
    const fb = timeouts.current >= 2 ? "你好几次卡壳，甲方直接替你拍了板。"
      : (e.skill || 0) + (e.dignity || 0) >= 18 ? "你反应贼快，每条都接得稳，纯纯老乙方的肌肉记忆。"
      : "稀里糊涂答完一轮，有得有失吧。";
    onResolve({ effects: e, feedback: fb });
  }
  const cur = rounds[i];
  return (
    <div className="p-5 pop">
      <Speaker scene={scene} />
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-bold disp flex items-center gap-1.5" style={{ color: "#fbbf24" }}><Gauge size={15} /> 第 {Math.min(i + 1, rounds.length)}/{rounds.length} 弹</span>
        <span className="text-xs" style={{ color: flash === "timeout" ? "#fb7185" : "#7c8597" }}>{flash === "timeout" ? "超时！愣住了" : flash ? "已选" : "快选！"}</span>
      </div>
      {cur && (<>
        <div className="rounded-xl p-4 mb-3 text-center text-base font-bold flash" style={{ background: "#3a1f24", color: "#fda4af", minHeight: 64 }}>{cur.prompt}</div>
        <div className="h-1.5 rounded-full overflow-hidden mb-3" style={{ background: "#0c0e14" }}>
          <div className="h-full rounded-full" style={{ width: `${time}%`, background: time < 35 ? "#e63946" : "#fbbf24", transition: "width .04s linear" }} />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button onClick={() => pick("L")} className="rounded-xl py-4 text-sm font-bold transition-transform hover:scale-[1.02]" style={{ background: "#1b1f2b", border: "1px solid #2a2f3d", color: "#e7e9ee" }}>{cur.left.label}</button>
          <button onClick={() => pick("R")} className="rounded-xl py-4 text-sm font-bold transition-transform hover:scale-[1.02]" style={{ background: "#1b1f2b", border: "1px solid #2a2f3d", color: "#e7e9ee" }}>{cur.right.label}</button>
        </div>
        <div className="text-center text-xs mt-3" style={{ color: "#4b5263" }}>读条走完没选 = 甲方替你拍板</div>
      </>)}
    </div>
  );
}

/* ============================ 交互：公关危机灭火（可中途死亡） ============================ */
function FirefightScene({ scene, onResolve }) {
  const N = 9;
  const duration = scene.duration || 14000;
  const maxLeak = scene.maxLeak || 4;
  const life = scene.bubbleLife || 1300;
  const [cells, setCells] = useState(Array(N).fill(0)); // 0=空, 否则为生成时间戳
  const [doused, setDoused] = useState(0);
  const [leaked, setLeaked] = useState(0);
  const [left, setLeft] = useState(100);
  const cellsRef = useRef(Array(N).fill(0));
  const dousedRef = useRef(0), leakedRef = useRef(0);
  const startRef = useRef(Date.now());
  const doneRef = useRef(false), tickRef = useRef(null);

  function finish() {
    if (doneRef.current) return; doneRef.current = true; clearInterval(tickRef.current);
    if (leakedRef.current >= maxLeak) {
      onResolve({ effects: { sanity: -12, dignity: -15, skill: 5 },
        feedback: "舆情彻底失控，负面烧穿了热搜……",
        gameOver: { tone: "#e63946", title: "公关事故 · 一夜下岗", body: "负面像野草一样刷满评论区，你删一条冒三条。第二天，甲方甩来一句「我们需要重新评估合作」——你的工位被清空，群也被移出。这局结束，连复盘都不用你写了。" } });
    } else {
      const d = dousedRef.current;
      const res = d >= 10 ? { effects: { skill: 16, dignity: 12, sanity: -8 }, feedback: `灭了 ${d} 团火、只漏了 ${leakedRef.current} 个，危机被你死死摁住。手速就是战斗力。` }
        : { effects: { skill: 8, dignity: 4, sanity: -10 }, feedback: `灭了 ${d} 团、漏了 ${leakedRef.current} 个，险过。后台还在连夜删评论，但没爆。` };
      onResolve(res);
    }
  }

  useEffect(() => {
    startRef.current = Date.now();
    tickRef.current = setInterval(() => {
      const now = Date.now();
      const arr = [...cellsRef.current];
      let changed = false;
      for (let i = 0; i < N; i++) { if (arr[i] && now - arr[i] > life) { arr[i] = 0; leakedRef.current++; changed = true; } }
      const active = arr.filter(Boolean).length;
      if (active < 4 && Math.random() < 0.32) {
        const empties = arr.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
        if (empties.length) { arr[empties[Math.floor(Math.random() * empties.length)]] = now; changed = true; }
      }
      if (changed) { cellsRef.current = arr; setCells(arr); }
      setLeaked(leakedRef.current);
      setLeft(Math.max(0, 100 - ((now - startRef.current) / duration) * 100));
      if (now - startRef.current >= duration || leakedRef.current >= maxLeak) finish();
    }, 120);
    return () => clearInterval(tickRef.current);
    // eslint-disable-next-line
  }, []);

  function tap(i) {
    if (doneRef.current || !cellsRef.current[i]) return;
    const arr = [...cellsRef.current]; arr[i] = 0; cellsRef.current = arr; setCells(arr);
    dousedRef.current++; setDoused(dousedRef.current);
  }

  return (
    <div className="p-5 pop">
      <Speaker scene={scene} /><Bubble>{scene.demand}</Bubble>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-bold disp flex items-center gap-1.5" style={{ color: "#e63946" }}><Flame size={15} /> 已灭 {doused}</span>
        <span className="text-xs font-bold disp" style={{ color: leaked >= maxLeak - 1 ? "#fb7185" : "#7c8597" }}>漏 {leaked}/{maxLeak} 就完蛋</span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden mb-3" style={{ background: "#0c0e14" }}>
        <div className="h-full rounded-full" style={{ width: `${left}%`, background: "#fbbf24", transition: "width .12s linear" }} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {cells.map((v, i) => (
          <button key={i} onClick={() => tap(i)}
            className="aspect-square rounded-xl flex items-center justify-center text-2xl transition-all"
            style={{ background: v ? "#3a1f24" : "#12151f", border: `1px solid ${v ? "#e63946" : "#20242f"}`, transform: v ? "scale(1)" : "scale(0.96)" }}>
            {v ? "🔥" : ""}
          </button>
        ))}
      </div>
      <div className="text-center text-xs mt-3" style={{ color: "#4b5263" }}>点掉冒出来的负面 · 撑到时间结束</div>
    </div>
  );
}

/* ============================ 交互：记住甲方的「重点」（记忆） ============================ */
function MemoryScene({ scene, onResolve }) {
  const opts = scene.options;
  const len = scene.len || 4;
  const seq = useRef(Array.from({ length: len }, () => Math.floor(Math.random() * opts.length))).current;
  const [stage, setStage] = useState("show"); // show | input
  const [lit, setLit] = useState(-1);
  const [pos, setPos] = useState(0);
  const doneRef = useRef(false);

  useEffect(() => {
    let step = 0; const total = len * 2;
    const id = setInterval(() => {
      if (step >= total) { clearInterval(id); setLit(-1); setStage("input"); return; }
      setLit(step % 2 === 0 ? seq[Math.floor(step / 2)] : -1);
      step++;
    }, 560);
    return () => clearInterval(id);
    // eslint-disable-next-line
  }, []);

  function tap(oi) {
    if (stage !== "input" || doneRef.current) return;
    if (oi !== seq[pos]) {
      doneRef.current = true;
      onResolve({ effects: { sanity: -10, dignity: -5, skill: 4 }, feedback: "你把甲方那串重点记岔了，方向跑偏，返工三版。甲方：「我不是这个意思啊。」" });
      return;
    }
    const np = pos + 1; setPos(np);
    if (np >= len) {
      doneRef.current = true;
      onResolve({ effects: { skill: 14, dignity: 8, sanity: -3 }, feedback: "你一字不差把那串「重点」复述了出来，甲方眼睛一亮：「对！就要这种默契！」" });
    }
  }

  return (
    <div className="p-5 pop">
      <Speaker scene={scene} /><Bubble>{scene.demand}</Bubble>
      <div className="text-center text-xs mb-3" style={{ color: stage === "show" ? "#fbbf24" : "#a3e635" }}>
        {stage === "show" ? "👀 记住顺序……" : `轮到你：第 ${pos + 1}/${len} 个`}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {opts.map((o, i) => (
          <button key={o.id} onClick={() => tap(i)} disabled={stage !== "input"}
            className="rounded-xl py-4 flex flex-col items-center gap-1 transition-all"
            style={{ background: lit === i ? "#1a2410" : "#1b1f2b", border: `1px solid ${lit === i ? "#a3e635" : "#2a2f3d"}`, boxShadow: lit === i ? "0 0 12px #a3e63566" : "none", transform: lit === i ? "scale(1.04)" : "scale(1)" }}>
            <span className="text-2xl">{o.emoji}</span>
            <span className="text-xs" style={{ color: "#cdd3df" }}>{o.label}</span>
          </button>
        ))}
      </div>
      <div className="text-center text-xs mt-3" style={{ color: "#4b5263" }}>看完闪烁，照原顺序点回去</div>
    </div>
  );
}

/* ============================ 交互：三次试错 choice（甲方形容词迷宫） ============================ */
function ChoiceRetryScene({ scene, onResolve }) {
  const choices = scene.choices;
  const [tried, setTried] = useState([]);
  const doneRef = useRef(false);
  function pick(i) {
    if (doneRef.current || tried.includes(i)) return;
    const nt = [...tried, i];
    setTried(nt);
    if (nt.length >= choices.length) {
      doneRef.current = true;
      setTimeout(() => onResolve({ effects: scene.effects || { sanity: -14, skill: 6, dignity: -4 }, feedback: scene.finalFeedback }), 1300);
    }
  }
  return (
    <div className="p-5 pop">
      <Speaker scene={scene} /><Bubble>{scene.demand}</Bubble>
      {scene.source && (
        <div className="rounded-xl p-3 mb-4 text-sm leading-relaxed" style={{ background: "#0f1320", border: "1px solid #20242f", color: "#9aa3b2" }}>
          <span style={{ color: "#5a5f6d" }}>原句：</span>{scene.source}
        </div>
      )}
      {tried.length > 0 && (
        <div className="space-y-2 mb-4">
          {tried.map((idx, k) => (
            <div key={k} className="rounded-lg px-3 py-2 text-sm flash" style={{ background: "#2a1417", border: "1px solid #4a1f24", color: "#fca5a5" }}>
              {choices[idx].feedback}
            </div>
          ))}
        </div>
      )}
      <div className="space-y-2">
        {choices.map((c, i) => {
          const used = tried.includes(i);
          return (
            <button key={i} onClick={() => pick(i)} disabled={used}
              className="w-full text-left rounded-xl px-4 py-3 text-sm transition-all"
              style={{ background: used ? "#0f1320" : "#1b1f2b", border: `1px solid ${used ? "#20242f" : "#2a2f3d"}`, color: used ? "#4b5263" : "#e7e9ee", textDecoration: used ? "line-through" : "none", cursor: used ? "not-allowed" : "pointer" }}>
              {c.text}
            </button>
          );
        })}
      </div>
      <div className="text-center text-xs mt-3" style={{ color: "#4b5263" }}>
        {tried.length < choices.length ? `已试 ${tried.length}/${choices.length} 版 · Robert 还在摇头` : "三版试完……"}
      </div>
    </div>
  );
}

/* ============================ 交互：logo 再大一点（拖拽缩放，主视觉窒息） ============================ */
function LogoResizeScene({ scene, onResolve }) {
  const [pct, setPct] = useState(0.08);
  const b = scene.bands || {};
  const react =
    pct < 0.10 ? (b.tiny || "还是有点 subtle，我老板可能以为这钱白花了。")
    : pct < 0.25 ? (b.small || "有进步，但 presence 还不够 strong，再 push 一点。")
    : pct < 0.45 ? (b.mid || "差不多了，但还能更 hero 一点。")
    : pct < 0.65 ? (b.good || "Exactly！这才有 brand exposure。")
    : (b.huge || "有点 aggressive，但我喜欢。");
  const canSubmit = pct >= 0.45;
  const sideFrac = Math.min(0.96, Math.sqrt(pct)); // 面积占比 → 边长占比

  function submit() {
    if (pct < 0.45) return;
    if (pct < 0.65) onResolve({ effects: { skill: 14, money: 6, dignity: -8, sanity: -4 }, feedback: scene.winFb || "Jessica：「Exactly！」行，产品可以看不清，logo 必须大到老板安心。" });
    else onResolve({ effects: { skill: 10, money: 4, dignity: -16, sanity: -5 }, feedback: scene.costFb || "Jessica：「有点 aggressive，但我喜欢。」主视觉阵亡，logo 独自美丽。" });
  }
  function hold() {
    onResolve({ effects: { dignity: 14, money: -6, skill: -8, sanity: 2 }, feedback: scene.holdFb || "你坚持保留了呼吸感。Jessica 礼貌地沉默三秒，你守住了美学，丢了甲方的信任。" });
  }

  return (
    <div className="p-5 pop">
      <Speaker scene={scene} /><Bubble>{scene.demand}</Bubble>
      <div className="relative w-full rounded-xl overflow-hidden mb-3" style={{ aspectRatio: "4 / 5", background: "linear-gradient(160deg,#1b2433,#0f1320)", border: "1px solid #20242f" }}>
        <div className="absolute left-0 right-0 text-center text-sm tracking-wide" style={{ top: "8%", color: "#cdd3df" }}>{scene.posterTitle || "全新 OTA · 智启未来"}</div>
        <div className="absolute" style={{ left: "50%", top: "54%", transform: "translate(-50%,-50%)", fontSize: "44px" }}>🚗</div>
        <div className="absolute left-0 right-0 text-center text-xs" style={{ bottom: "7%", color: "#7c8597" }}>立即预约试驾</div>
        <div className="absolute flex items-center justify-center rounded-2xl"
          style={{ left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: `${sideFrac * 100}%`, height: `${sideFrac * 100}%`,
            background: "#e63946", color: "#fff", boxShadow: "0 8px 28px #00000077", transition: "width .1s linear, height .1s linear" }}>
          <span className="disp" style={{ fontWeight: 800, letterSpacing: "0.12em", fontSize: `${Math.max(11, sideFrac * 46)}px` }}>LOGO</span>
        </div>
      </div>
      <div className="text-center text-xs mb-1" style={{ color: "#7c8597" }}>logo 占画面 <span className="disp text-sm" style={{ color: pct >= 0.45 ? "#a3e635" : "#fbbf24" }}>{Math.round(pct * 100)}%</span></div>
      <input type="range" min={3} max={85} value={Math.round(pct * 100)} onChange={(e) => setPct(Number(e.target.value) / 100)} className="w-full mb-3" style={{ accentColor: "#e63946" }} />
      <div className="rounded-xl px-3 py-2 mb-3 text-sm flash" style={{ background: "#0f1320", border: "1px dashed #2a2f3d", color: pct >= 0.45 ? "#a3e635" : "#fca5a5" }}>Jessica：「{react}」</div>
      <button onClick={submit} disabled={!canSubmit} className="w-full rounded-xl py-3 font-bold disp tracking-widest mb-2 transition-opacity"
        style={{ background: canSubmit ? "#e63946" : "#1b1f2b", color: canSubmit ? "#fff" : "#5a5f6d", border: canSubmit ? "none" : "1px solid #2a2f3d", cursor: canSubmit ? "pointer" : "not-allowed" }}>
        {canSubmit ? "交给老板过目 →" : "Jessica 还没点头，再大点…"}
      </button>
      <button onClick={hold} className="w-full text-xs py-2 transition-opacity hover:opacity-80" style={{ color: "#7c8597" }}>坚持保留呼吸感，不放大了 →</button>
    </div>
  );
}

/* ============================ 突发事件：微信消息突然跳出（动态） ============================ */
function WechatEvent({ event, onContinue }) {
  const msgs = event.messages && event.messages.length ? event.messages : [event.message || "在吗？"];
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(true);
  const [done, setDone] = useState(false);
  useEffect(() => {
    let i = 0; const timers = [];
    const step = () => {
      if (i >= msgs.length) { setTyping(false); timers.push(setTimeout(() => setDone(true), 400)); return; }
      setTyping(true);
      timers.push(setTimeout(() => {
        i += 1; setShown(i); setTyping(false);
        timers.push(setTimeout(step, 460));
      }, i === 0 ? 1000 : 820));
    };
    step();
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line
  }, []);

  const Avatar = () => (<div className="flex items-center justify-center rounded-md shrink-0" style={{ width: 32, height: 32, background: "#d8d8d8", fontSize: 16 }}>🧑‍💼</div>);

  return (
    <div className="p-5">
      <div className="wxpop rounded-2xl overflow-hidden mb-4" style={{ background: "#ededed", boxShadow: "0 14px 40px #00000088" }}>
        <div className="flex items-center gap-2 px-3 py-2" style={{ background: "#f6f6f6", borderBottom: "1px solid #e0e0e0" }}>
          <span style={{ color: "#181818", fontSize: 17, lineHeight: 1 }}>‹</span>
          <span className="text-sm font-medium mx-auto" style={{ color: "#181818" }}>{event.sender || "甲方·王总"}</span>
          <span style={{ color: "#181818", fontSize: 16, letterSpacing: 1 }}>···</span>
        </div>
        <div className="px-3 py-3 space-y-2" style={{ minHeight: 96 }}>
          <div className="text-center text-xs" style={{ color: "#9a9a9a" }}>{event.time || "周六 23:47"}</div>
          {msgs.slice(0, shown).map((m, k) => (
            <div key={k} className="flex items-start gap-2 wxmsg"><Avatar />
              <div className="rounded-lg px-3 py-2 text-sm" style={{ background: "#fff", color: "#181818", maxWidth: "76%", borderTopLeftRadius: 3 }}>{m}</div>
            </div>
          ))}
          {typing && (
            <div className="flex items-start gap-2 wxmsg"><Avatar />
              <div className="rounded-lg px-3.5 py-3 flex items-center gap-1.5" style={{ background: "#fff", borderTopLeftRadius: 3 }}>
                {[0, 1, 2].map((d) => <span key={d} className="wxdot" style={{ width: 6, height: 6, borderRadius: 99, background: "#9a9a9a", display: "inline-block", animationDelay: `${d * 0.2}s` }} />)}
              </div>
            </div>
          )}
        </div>
      </div>
      {done ? (
        <div className="flash">
          <div className="text-sm mb-4 leading-relaxed text-center" style={{ color: "#9aa3b2" }}>{event.desc}</div>
          <div className="text-center">
            <div className="inline-block text-xs px-3 py-1.5 rounded-full mb-4 disp font-bold" style={{ background: "#2a1417", color: "#fb7185" }}>
              {Object.entries(event.eff).map(([k, dv]) => `${STAT_META[k].label} ${dv >= 0 ? "+" : ""}${dv}`).join("　")}
            </div>
          </div>
          <button onClick={onContinue} className="w-full rounded-xl py-3 font-bold disp tracking-widest transition-opacity hover:opacity-90" style={{ background: "#67e8f9", color: "#06222b" }}>叹口气，点开 →</button>
        </div>
      ) : (
        <div className="text-center text-xs" style={{ color: "#5a5f6d" }}>{typing ? "对方正在输入…" : "　"}</div>
      )}
    </div>
  );
}

/* ============================ 交互：热词融合（把 AI 硬塞进茶歇区） ============================ */
const KW_REACT = [
  { r: "有点意思，但 AI 感还能再强一点。", p: "咖啡还没喝，PPT 已经开始说胡话。" },
  { r: "这个挺高级，就是茶歇区听起来不像茶歇区了。", p: "恭喜，三明治失去本名，正式升维成沉浸式场域。" },
];
const KW_TPL = [
  "发布会茶歇区以{0}为灵感，围绕咖啡、甜点与轻食，打造一处融合{1}的多元感官空间。嘉宾可通过{2}自由交流，在轻松氛围里感受品牌的前沿温度。",
  "茶歇区将{0}、{1}与{2}式体验熔于一炉——咖啡补给与轻食服务不再只是吃喝，而是一场可被感知的沉浸式场域。",
  "本届茶歇区以{0}的即时响应为概念，串联咖啡、甜点与现场社交，叠加{1}与{2}能力，为嘉宾开启更具未来感的休憩体验。",
];
const KW_OVERLOAD = "依托{all}等能力，发布会茶歇区将通过自然语言激活多元 Skills，构建一个 AI 原生的媒体休憩与社交新场域。";
function KeywordMixScene({ scene, onResolve }) {
  const words = scene.words || ["世界模型", "多模态", "AIGC", "端侧 AI", "Skills", "自然语言"];
  const who = (scene.speaker || "甲方").replace(/^甲方[·・]?/, "");
  const tpls = scene.templates && scene.templates.length ? scene.templates : KW_TPL;
  const reacts = scene.reactions && scene.reactions.length ? scene.reactions : KW_REACT;
  const lucid = scene.lucid || { word: "端侧 AI", r: "端侧 AI 跟咖啡有什么关系？", p: "你沉默了。原来甲方也不是完全没底线，只是底线出现得比较随机。" };
  const overR = scene.overload || { r: "很 AI，但我看不出这是茶歇。", p: "很好，咖啡还在，人的理解力没了。" };
  const [sel, setSel] = useState([]);
  const [result, setResult] = useState(null);

  function toggle(i) {
    if (result) return;
    setSel((s) => s.includes(i) ? s.filter((x) => x !== i) : (s.length >= 3 ? s : [...s, i]));
  }
  function fill(ws) {
    const t = tpls[Math.floor(Math.random() * tpls.length)];
    return t.replace("{0}", ws[0]).replace("{1}", ws[1]).replace("{2}", ws[2]);
  }
  function gen(overload) {
    const ws = (overload ? words.map((_, i) => i) : sel).map((i) => words[i]);
    let text, reaction, punch;
    if (overload) {
      text = (scene.overloadTpl || KW_OVERLOAD).replace("{all}", ws.join("、"));
      reaction = overR.r; punch = overR.p;
    } else if (ws.includes(lucid.word)) {
      text = fill(ws); reaction = lucid.r; punch = lucid.p;
    } else {
      text = fill(ws); const r = reacts[Math.floor(Math.random() * reacts.length)]; reaction = r.r; punch = r.p;
    }
    if (overload) setSel(words.map((_, i) => i));
    setResult({ text, reaction, punch, overload: !!overload });
  }
  function deliver() {
    const o = result.overload;
    onResolve({ effects: o ? { skill: 8, money: 2, sanity: -12, dignity: -8 } : { skill: 12, money: 4, sanity: -6, dignity: -4 },
      feedback: `${who}：「${result.reaction}」${result.punch}` });
  }

  return (
    <div className="p-5 pop">
      <Speaker scene={scene} /><Bubble>{scene.demand}</Bubble>
      <div className="rounded-xl p-3 mb-4 text-sm leading-relaxed" style={{ background: "#0f1320", border: "1px solid #20242f", color: "#9aa3b2" }}>
        <span style={{ color: "#5a5f6d" }}>原始文案：</span>{scene.source}
      </div>
      {!result ? (<>
        <div className="text-xs mb-2" style={{ color: "#7c8597" }}>选 3 个热词，给茶歇区「赋能」一下 · 已选 <span className="disp" style={{ color: sel.length === 3 ? "#a3e635" : "#fbbf24" }}>{sel.length}/3</span></div>
        <div className="flex flex-wrap gap-2 mb-4">
          {words.map((w, i) => {
            const on = sel.includes(i);
            return (
              <button key={i} onClick={() => toggle(i)}
                className="text-sm px-3 py-2 rounded-xl transition-all"
                style={{ background: on ? "#1a2410" : "#1b1f2b", border: `1px solid ${on ? "#a3e635" : "#2a2f3d"}`, color: on ? "#a3e635" : "#cdd3df" }}>
                {on ? "✓ " : ""}{w}
              </button>
            );
          })}
        </div>
        <button onClick={() => gen(false)} disabled={sel.length !== 3}
          className="w-full rounded-xl py-3 font-bold disp tracking-widest mb-2 transition-opacity"
          style={{ background: sel.length === 3 ? "#e63946" : "#1b1f2b", color: sel.length === 3 ? "#fff" : "#5a5f6d", border: sel.length === 3 ? "none" : "1px solid #2a2f3d", cursor: sel.length === 3 ? "pointer" : "not-allowed" }}>
          生成文案 →
        </button>
        <button onClick={() => gen(true)} className="w-full text-xs py-2 transition-opacity hover:opacity-80" style={{ color: "#7c8597" }}>我全都要，6 个全塞进去 →</button>
      </>) : (<>
        <div className="text-xs mb-1.5" style={{ color: "#7c8597" }}>生成的茶歇区文案：</div>
        <div className="rounded-xl p-4 mb-3 text-sm leading-relaxed flash" style={{ background: "#12151f", border: "1px solid #2a2f3d", color: "#e7e9ee" }}>{result.text}</div>
        <div className="rounded-xl px-3 py-2.5 mb-4 text-sm flash" style={{ background: "#0f1320", border: "1px dashed #2a2f3d", color: result.overload ? "#fb7185" : "#a3e635" }}>{who}：「{result.reaction}」</div>
        <button onClick={deliver} className="w-full rounded-xl py-3 font-bold disp tracking-widest mb-2 transition-opacity hover:opacity-90" style={{ background: "#e63946", color: "#fff" }}>就这版，交了 →</button>
        <button onClick={() => { setResult(null); setSel([]); }} className="w-full text-xs py-2 transition-opacity hover:opacity-80" style={{ color: "#7c8597" }}>← 重选</button>
      </>)}
    </div>
  );
}

/* ============================ 交互：小红书互关危机（限时藏笔记） ============================ */
function PanicGame({ scene, closer, onResolve }) {
  const danger = scene.dangerous || [];
  const safe = scene.safe || [];
  const DURATION = scene.duration || 10000;
  const [posts] = useState(() => shuffle([...danger.map((t) => ({ t, danger: true })), ...safe.map((t) => ({ t, danger: false }))]));
  const [hidden, setHidden] = useState([]);
  const [left, setLeft] = useState(100);
  const hiddenRef = useRef([]), doneRef = useRef(false), startRef = useRef(Date.now());

  function finish() {
    if (doneRef.current) return; doneRef.current = true;
    const leaked = posts.filter((p, i) => p.danger && !hiddenRef.current.includes(i));
    if (leaked.length === 0) {
      onResolve({ effects: { skill: 10, sanity: -6, dignity: 4 },
        feedback: (scene.winFb || "你手速爆发，十秒内把发疯文学全藏好。Cindy 总：「哇，你生活还挺精致的。」互联网人格抢救成功，乙方人格暂时下线。") + " " + closer });
    } else {
      const lose = (scene.loseFb || "你漏藏了一篇《{leaked}》。Cindy 总停顿三秒：「哈哈，你这个写得还挺真实。」完了——她笑了，但没有完全笑。").replace("{leaked}", leaked[0].t);
      onResolve({ effects: { sanity: -10, dignity: -8, skill: 4 }, feedback: lose + " " + closer });
    }
  }
  useEffect(() => {
    startRef.current = Date.now();
    const id = setInterval(() => {
      const el = Date.now() - startRef.current;
      setLeft(Math.max(0, 100 - (el / DURATION) * 100));
      if (el >= DURATION) { clearInterval(id); finish(); }
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line
  }, []);
  function hide(i) {
    if (doneRef.current || hiddenRef.current.includes(i)) return;
    const nh = [...hiddenRef.current, i]; hiddenRef.current = nh; setHidden(nh);
    if (posts.every((p, j) => !p.danger || nh.includes(j))) setTimeout(finish, 250);
  }
  const secs = Math.max(0, Math.ceil((left / 100) * DURATION / 1000));
  return (
    <div className="p-5 pop">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-bold" style={{ color: "#e63946" }}>📕 Cindy 总正在翻你的主页…</span>
        <span className="disp font-bold text-lg" style={{ color: left < 35 ? "#fb7185" : "#fbbf24" }}>{secs}s</span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden mb-2" style={{ background: "#0c0e14" }}>
        <div className="h-full" style={{ width: `${left}%`, background: "#e63946", transition: "width .1s linear" }} />
      </div>
      <div className="text-xs mb-3" style={{ color: "#7c8597" }}>快！点掉可能社死的发疯笔记，藏起来（生活向的不用管）</div>
      <div className="grid grid-cols-2 gap-2">
        {posts.map((p, i) => {
          const h = hidden.includes(i);
          return (
            <button key={i} onClick={() => hide(i)} disabled={h} className="text-left rounded-xl p-2.5 transition-all flex items-center" style={{ background: h ? "#0f1320" : "#1b1f2b", border: `1px solid ${h ? "#20242f" : "#2a2f3d"}`, minHeight: 62, cursor: h ? "default" : "pointer" }}>
              {h ? <span className="text-xs" style={{ color: "#5a5f6d" }}>🔒 已设为仅自己可见</span>
                 : <span className="text-xs leading-snug" style={{ color: "#e7e9ee" }}>📕 {p.t}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SocialPanicScene({ scene, onResolve }) {
  const [stage, setStage] = useState("intro");
  const closer = scene.closer || "乙方的社交账号从来不是账号，是精神垃圾桶——而甲方总在你刚倒完垃圾时，问能不能打开看看。";
  if (stage === "panic") return <PanicGame scene={scene} closer={closer} onResolve={onResolve} />;
  const opt = (label, sub, onClick) => (
    <button onClick={onClick} className="w-full text-left rounded-xl px-4 py-3 flex items-start gap-3 transition-all duration-150 hover:translate-x-1"
      style={{ background: "#1b1f2b", border: "1px solid #2a2f3d", color: "#e7e9ee" }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#e63946")} onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#2a2f3d")}>
      <span className="flex-1"><span className="text-sm block">{label}</span>{sub && <span className="block text-xs mt-0.5" style={{ color: "#7c8597" }}>{sub}</span>}</span>
      <ChevronRight size={16} style={{ color: "#6b7280", marginTop: 2, flexShrink: 0 }} />
    </button>
  );
  return (
    <div className="p-5 pop">
      <Speaker scene={scene} /><Bubble>{scene.demand}</Bubble>
      <div className="space-y-2.5">
        {opt(scene.hideLabel || "好的呀，我扫您～", "⏱ 进入限时藏笔记", () => setStage("panic"))}
        {opt(scene.followLabel || "先互关，过几天偷偷移除粉丝", null, () => onResolve({ effects: { skill: 6, dignity: 2, sanity: -2 }, feedback: (scene.followFb || "你当场笑着互关，回家设了仅自己可见，三天后又偷偷移除粉丝。一周后她问「怎么看不到你笔记了」，你微笑：「小红书又抽风了吧。」锅终于轮到平台背了。") + " " + closer }))}
        {opt(scene.stallLabel || "战术性拖延：这号我不太用，先领礼品等下加您～", null, () => onResolve({ effects: { sanity: 6, dignity: 5, skill: 4 }, feedback: (scene.stallFb || "你用领礼品、拍照、找同事、手机没电四连招拖过了现场。Cindy 总转头去跟别人互关了。你保住了小红书，也保住了最后一点发疯自由。") + " " + closer }))}
      </div>
    </div>
  );
}

const Speaker = ({ scene }) => (<>
  <div className="text-xs mb-1" style={{ color: "#7c8597" }}>{scene.speaker}</div>
  <div className="text-base font-bold mb-3" style={{ color: "#fff" }}>{scene.title}</div>
</>);
const Bubble = ({ children }) => (<div className="rounded-xl p-4 mb-4 leading-relaxed text-sm" style={{ background: "#0f1320", border: "1px solid #20242f", color: "#cdd3df" }}>{children}</div>);

/* ================================ 主组件 ================================ */
export default function App() {
  const [content, setContent] = useState(() => ({ pool: POOL, boss: BOSS }));
  const [mode, setMode] = useState("play"); // play | edit
  const [run, setRun] = useState(() => buildRun(POOL, BOSS));
  const [idx, setIdx] = useState(0);
  const [stats, setStats] = useState(START_STATS);
  const [phase, setPhase] = useState("playing");
  const [pending, setPending] = useState(null);
  const [ending, setEnding] = useState(null);
  const [levelUp, setLevelUp] = useState(null);
  const [event, setEvent] = useState(null);   // 当前随机事件
  const [mod, setMod] = useState(null);        // 单关状态修正
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [eventsSeen, setEventsSeen] = useState([]);
  const saveTimer = useRef(null);

  // 载入上次保存的文案（localStorage，部署后浏览器原生可用）
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const c = JSON.parse(raw);
        if (c && Array.isArray(c.pool) && c.boss) { setContent(c); setRun(buildRun(c.pool, c.boss)); }
      }
    } catch (e) { /* 没存过或读取失败，用默认 */ }
  }, []);

  function persist(c) {
    try {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(c)); } catch (e) {} }, 500);
    } catch (e) {}
  }
  function updateContent(c) { setContent(c); persist(c); }
  function resetContent() {
    const def = { pool: POOL, boss: BOSS };
    setContent(def); setRun(buildRun(POOL, BOSS));
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
  }
  function toPlay() {
    setRun(buildRun(content.pool, content.boss)); setIdx(0); setStats(START_STATS);
    setPhase("playing"); setPending(null); setEnding(null); setLevelUp(null);
    setEvent(null); setMod(null); setCombo(0); setMaxCombo(0); setEventsSeen([]); setMode("play");
  }

  const scene = run[idx];
  const level = useMemo(() => levelOf(stats.skill), [stats.skill]);
  const isLast = idx >= run.length - 1;

  function resolve(res) {
    let eff = { ...res.effects };
    // 状态修正
    if (mod === "goodmood") for (const k in eff) { if (eff[k] > 0) eff[k] = Math.round(eff[k] * 2); }
    if (mod === "badmood") for (const k in eff) { if (eff[k] < 0) eff[k] = Math.round(eff[k] * 1.5); }
    if (mod === "shield" && (eff.dignity || 0) < 0) eff.dignity = 0;
    if (mod === "inspire") eff.skill = (eff.skill || 0) + 5;
    // 连击：连续提升能力
    const nc = (eff.skill || 0) > 0 ? combo + 1 : 0;
    if (nc >= 3) eff.skill = (eff.skill || 0) + 3; // 连击奖励
    setCombo(nc); setMaxCombo((m) => Math.max(m, nc)); setMod(null);

    const ns = { ...stats };
    for (const k in eff) ns[k] = clamp(ns[k] + eff[k]);
    const before = levelOf(stats.skill), after = levelOf(ns.skill);
    setLevelUp(after.name !== before.name && ns.skill > stats.skill ? after : null);
    setStats(ns);
    let dead = null;
    if (ns.sanity <= 0) dead = "sanity"; else if (ns.dignity <= 0) dead = "dignity"; else if (ns.money <= 0) dead = "money";
    setPending({ effects: eff, feedback: res.feedback, dead, gameOver: res.gameOver || null, combo: nc >= 2 ? nc : 0 }); setPhase("feedback");
  }
  function advance() {
    if (pending.gameOver) { setEnding(pending.gameOver); setPhase("ending"); return; }
    if (pending.dead) { setEnding(BAD_ENDINGS[pending.dead]); setPhase("ending"); return; }
    if (isLast) { setEnding(computeEnding(stats)); setPhase("ending"); return; }
    const ni = idx + 1;
    setIdx(ni); setPending(null); setLevelUp(null);
    const next = run[ni];
    if (next && !next.boss && Math.random() < 0.4) { setEvent(pickEvent()); setPhase("event"); }
    else setPhase("playing");
  }
  function handleEvent() {
    const ev = event; setEvent(null);
    setEventsSeen((a) => [...a, ev.title]);
    if (ev.kind === "mod") { setMod(ev.mod); setPhase("playing"); return; }
    const ns = { ...stats };
    for (const k in ev.eff) ns[k] = clamp(ns[k] + ev.eff[k]);
    setStats(ns);
    let dead = null;
    if (ns.sanity <= 0) dead = "sanity"; else if (ns.dignity <= 0) dead = "dignity"; else if (ns.money <= 0) dead = "money";
    if (dead) { setEnding(BAD_ENDINGS[dead]); setPhase("ending"); return; }
    setPhase("playing");
  }
  function restart() {
    setRun(buildRun(content.pool, content.boss)); setIdx(0); setStats(START_STATS);
    setPhase("playing"); setPending(null); setEnding(null); setLevelUp(null);
    setEvent(null); setMod(null); setCombo(0); setMaxCombo(0); setEventsSeen([]);
  }

  function renderScene() {
    const k = scene.id;
    if (scene.type === "choice")
      return (<div className="p-5 pop">
        <Speaker scene={scene} /><Bubble>“{scene.demand}”</Bubble>
        {scene.context && <div className="text-xs mb-3 -mt-1" style={{ color: "#7c8597", fontStyle: "italic" }}>{scene.context}</div>}
        <div className="space-y-2.5">
          {scene.choices.map((c, i) => (
            <button key={i} onClick={() => resolve(c)} className="w-full text-left rounded-xl px-4 py-3 flex items-start gap-3 transition-all duration-150 hover:translate-x-1"
              style={{ background: "#1b1f2b", border: "1px solid #2a2f3d", color: "#e7e9ee" }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#e63946")} onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#2a2f3d")}>
              <span className="flex-1 min-w-0">
                <span className="text-sm block">{c.text}</span>
                {c.example && <span className="block mt-2 rounded-lg px-3 py-2 text-xs leading-relaxed" style={{ background: "#0f1320", border: "1px solid #20242f", color: "#9aa3b2", fontStyle: /[A-Za-z]/.test(c.example) ? "italic" : "normal" }}>{c.example}</span>}
              </span>
              <ChevronRight size={16} style={{ color: "#6b7280", marginTop: 2, flexShrink: 0 }} />
            </button>
          ))}
        </div>
      </div>);
    if (scene.type === "swatch")  return <SwatchScene key={k} scene={scene} onResolve={resolve} />;
    if (scene.type === "barrage") return <BarrageScene key={k} scene={scene} baseSanity={stats.sanity} onResolve={resolve} />;
    if (scene.type === "clicker") return <ClickerScene key={k} scene={scene} onResolve={resolve} />;
    if (scene.type === "slider")  return <SliderScene key={k} scene={scene} onResolve={resolve} />;
    if (scene.type === "rhythm")  return <RhythmScene key={k} scene={scene} onResolve={resolve} />;
    if (scene.type === "drag")    return <DragScene key={k} scene={scene} onResolve={resolve} />;
    if (scene.type === "blitz")   return <BlitzScene key={k} scene={scene} onResolve={resolve} />;
    if (scene.type === "firefight") return <FirefightScene key={k} scene={scene} onResolve={resolve} />;
    if (scene.type === "memory")  return <MemoryScene key={k} scene={scene} onResolve={resolve} />;
    if (scene.type === "choice_retry") return <ChoiceRetryScene key={k} scene={scene} onResolve={resolve} />;
    if (scene.type === "resize") return <LogoResizeScene key={k} scene={scene} onResolve={resolve} />;
    if (scene.type === "keyword_mix") return <KeywordMixScene key={k} scene={scene} onResolve={resolve} />;
    if (scene.type === "social_panic") return <SocialPanicScene key={k} scene={scene} onResolve={resolve} />;
    if (scene.type === "logo_resize") return <LogoResizeScene key={k} scene={scene} onResolve={resolve} />;
    return null;
  }

  return (
    <div className="min-h-screen w-full flex justify-center px-4 py-8" style={{ background: "#0c0e14", color: "#e7e9ee" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&display=swap');
        .disp { font-family: 'Oswald', sans-serif; letter-spacing: .02em; }
        @keyframes pop { 0%{transform:scale(.97);opacity:0} 100%{transform:scale(1);opacity:1} }
        .pop { animation: pop .26s ease-out both; }
        @keyframes flash { 0%{opacity:0;transform:translateY(6px)} 100%{opacity:1;transform:translateY(0)} }
        .flash { animation: flash .32s ease-out both; }
        @keyframes wxin { 0%{opacity:0;transform:translateY(-30px) scale(.94)} 55%{opacity:1;transform:translateY(5px) scale(1.015)} 100%{transform:translateY(0) scale(1)} }
        .wxpop { animation: wxin .5s cubic-bezier(.2,.8,.2,1) both; }
        @keyframes wxdot { 0%,100%{opacity:.3} 50%{opacity:1} }
        .wxdot { animation: wxdot 1.1s ease-in-out infinite; }
        @keyframes wxmsg { 0%{opacity:0;transform:translateY(8px) scale(.96)} 100%{opacity:1;transform:translateY(0) scale(1)} }
        .wxmsg { animation: wxmsg .28s ease-out both; }
      `}</style>

      <div className="w-full max-w-xl">
        {SHOW_EDITOR && mode === "edit" ? (
          <Editor content={content} onChange={updateContent} onPlay={toPlay} onReset={resetContent} />
        ) : (<>
        <div className="flex items-end justify-between mb-3 pop">
          <div>
            <div className="text-xs tracking-widest disp" style={{ color: "#6b7280" }}>当前称号</div>
            <div className="text-2xl font-bold disp" style={{ color: "#a3e635" }}>{level.name}</div>
            <div className="text-xs mt-0.5" style={{ color: "#7c8597" }}>{level.sub}</div>
          </div>
          <div className="text-right text-xs" style={{ color: "#6b7280" }}>
            <div className="disp tracking-widest">PARTY · B</div>
            <div className="disp tracking-widest text-base mb-1.5" style={{ color: "#e7e9ee" }}>乙游</div>
            {SHOW_EDITOR && (
            <button onClick={() => setMode("edit")} className="text-xs px-2.5 py-1 rounded-lg transition-opacity hover:opacity-80"
              style={{ background: "#1b1f2b", border: "1px solid #2a2f3d", color: "#a3e635" }}>✏️ 改文字</button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 mb-4">
          {run.map((s, i) => (
            <div key={i} className="flex-1 h-1 rounded-full transition-colors" title={s.tag}
              style={{ background: i < idx ? "#3f5a18" : i === idx ? "#e63946" : "#20242f" }} />
          ))}
          <span className="text-xs ml-1 disp" style={{ color: "#6b7280" }}>{idx + 1}/{run.length}</span>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-5">
          {Object.entries(STAT_META).map(([key, meta]) => {
            const Icon = meta.icon; const v = stats[key];
            return (
              <div key={key} className="rounded-lg p-2" style={{ background: "#151823", border: "1px solid #20242f" }}>
                <div className="flex items-center gap-1 mb-1.5"><Icon size={13} style={{ color: meta.color }} /><span className="text-xs" style={{ color: "#9aa3b2" }}>{meta.label}</span></div>
                <div className="h-1.5 rounded-full overflow-hidden mb-1" style={{ background: "#0c0e14" }}><div className="h-full rounded-full transition-all duration-500" style={{ width: `${v}%`, background: meta.color }} /></div>
                <div className="text-sm font-bold disp" style={{ color: meta.color }}>{v}</div>
              </div>
            );
          })}
        </div>

        {mod && (
          <div className="text-xs px-3 py-1.5 rounded-lg mb-3 text-center disp" style={{ background: "#12151f", border: "1px solid #2a2f3d", color: "#67e8f9" }}>
            当前状态：{MOD_LABEL[mod]}
          </div>
        )}

        {phase === "ending" ? (
          <Ending ending={ending} stats={stats} level={level} onRestart={restart} maxCombo={maxCombo} eventsSeen={eventsSeen} path={run.map((s) => s.tag)} />
        ) : phase === "event" && event ? (
          <div className="rounded-2xl overflow-hidden pop" style={{ background: "#151823", border: "1px solid #67e8f955" }}>
            <div className="px-5 py-3" style={{ background: "#1b1f2b", borderBottom: "1px solid #20242f" }}>
              <span className="text-xs disp tracking-widest" style={{ color: "#67e8f9" }}>突发事件 · EVENT</span>
            </div>
            {event.style === "wechat" ? (
              <WechatEvent event={event} onContinue={handleEvent} />
            ) : (
            <div className="p-6 text-center flash">
              <div className="text-5xl mb-3">{event.emoji}</div>
              <div className="text-lg font-bold mb-2" style={{ color: "#fff" }}>{event.title}</div>
              <div className="text-sm mb-4 leading-relaxed" style={{ color: "#cdd3df" }}>{event.desc}</div>
              <div className="inline-block text-xs px-3 py-1.5 rounded-full mb-5 disp font-bold" style={{ background: event.kind === "mod" ? "#1a2410" : (Object.values(event.eff)[0] >= 0 ? "#13241a" : "#2a1417"), color: event.kind === "mod" ? "#a3e635" : (Object.values(event.eff)[0] >= 0 ? "#4ade80" : "#fb7185") }}>
                {event.kind === "mod" ? MOD_LABEL[event.mod] : Object.entries(event.eff).map(([k, dv]) => `${STAT_META[k].label} ${dv >= 0 ? "+" : ""}${dv}`).join("　")}
              </div>
              <button onClick={handleEvent} className="w-full rounded-xl py-3 font-bold disp tracking-widest transition-opacity hover:opacity-90" style={{ background: "#67e8f9", color: "#06222b" }}>继续 →</button>
            </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden pop" style={{ background: "#151823", border: "1px solid #20242f" }}>
            <div className="px-5 py-3 flex items-center justify-between" style={{ background: "#1b1f2b", borderBottom: "1px solid #20242f" }}>
              <span className="text-xs disp tracking-widest" style={{ color: "#e63946" }}>{scene.boss ? "BOSS" : `关卡 ${idx + 1}`} · {scene.tag}</span>
              <span className="text-xs" style={{ color: "#7c8597" }}>需求工单 #{scene.id.toUpperCase()}</span>
            </div>
            {phase === "playing" ? renderScene() : (
              <div className="p-5 flash">
                {pending.combo >= 2 && <div className="rounded-xl px-4 py-2.5 mb-3 text-center disp tracking-widest font-bold" style={{ background: "#2a1407", border: "1px solid #5a3a18", color: "#fbbf24" }}>⚡ 乙方觉醒 ×{pending.combo}！连击中</div>}
                {levelUp && <div className="rounded-xl px-4 py-2.5 mb-3 text-center disp tracking-widest font-bold" style={{ background: "#1a2410", border: "1px solid #3f5a18", color: "#a3e635" }}>▲ 升级！你现在是「{levelUp.name}」</div>}
                <div className="rounded-xl p-4 mb-4 leading-relaxed text-sm" style={{ background: "#0f1320", border: "1px dashed #2a2f3d", color: "#cdd3df" }}>{pending.feedback}</div>
                <div className="flex flex-wrap gap-2 mb-4">
                  {Object.entries(pending.effects).map(([key, dv]) => (
                    <span key={key} className="text-xs px-2.5 py-1 rounded-full font-bold disp" style={{ background: dv >= 0 ? "#13241a" : "#2a1417", color: dv >= 0 ? "#4ade80" : "#fb7185", border: `1px solid ${dv >= 0 ? "#1f4030" : "#4a1f24"}` }}>{STAT_META[key].label} {dv >= 0 ? "+" : ""}{dv}</span>
                  ))}
                </div>
                <button onClick={advance} className="w-full rounded-xl py-3 font-bold disp tracking-widest transition-opacity hover:opacity-90" style={{ background: "#e63946", color: "#fff" }}>
                  {pending.dead || pending.gameOver || isLast ? "查看结局" : "继续闯关 →"}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="text-center text-xs mt-4" style={{ color: "#4b5263" }}>
          v9 · 10 种玩法（含可致命的危机灭火）· {content.pool.length} 关随机抽 {RUN_LEN} · 运气事件 / 连击 / 成就 · 文案可自改
        </div>
        </>)}
      </div>
    </div>
  );
}

/* ================================ 编辑器 ================================ */
const eInput = (v, on, ph) => (<input value={v ?? ""} onChange={(e) => on(e.target.value)} placeholder={ph || ""}
  className="w-full rounded-lg px-2.5 py-1.5 text-sm" style={{ background: "#0f1320", border: "1px solid #2a2f3d", color: "#e7e9ee" }} />);
const eArea = (v, on, ph) => (<textarea value={v ?? ""} onChange={(e) => on(e.target.value)} placeholder={ph || ""} rows={2}
  className="w-full rounded-lg px-2.5 py-1.5 text-sm" style={{ background: "#0f1320", border: "1px solid #2a2f3d", color: "#e7e9ee" }} />);
const eLbl = (t) => (<div className="text-xs mb-1 mt-2" style={{ color: "#7c8597" }}>{t}</div>);

function Editor({ content, onChange, onPlay, onReset }) {
  const [openIdx, setOpenIdx] = useState(0);
  const [io, setIo] = useState(null);            // null | "export" | "import"
  const [importText, setImportText] = useState("");
  const [msg, setMsg] = useState("");

  const scenes = [...content.pool, content.boss];
  const isBoss = (i) => i >= content.pool.length;

  const setScene = (i, ns) => isBoss(i)
    ? onChange({ ...content, boss: ns })
    : onChange({ ...content, pool: content.pool.map((s, j) => (j === i ? ns : s)) });
  const patch = (i, p) => setScene(i, { ...scenes[i], ...p });

  // 数组型字段的通用增删改（rejects / notes 等纯字符串数组）
  const setArr = (i, key, idx2, val) => { const s = scenes[i]; setScene(i, { ...s, [key]: s[key].map((x, j) => (j === idx2 ? val : x)) }); };
  const addArr = (i, key, val) => { const s = scenes[i]; setScene(i, { ...s, [key]: [...s[key], val] }); };
  const delArr = (i, key, idx2) => { const s = scenes[i]; setScene(i, { ...s, [key]: s[key].filter((_, j) => j !== idx2) }); };

  const setChoice = (i, ci, p) => { const s = scenes[i]; setScene(i, { ...s, choices: s.choices.map((c, j) => (j === ci ? { ...c, ...p } : c)) }); };
  const addChoice = (i) => { const s = scenes[i]; setScene(i, { ...s, choices: [...s.choices, { text: "新选项", effects: {}, feedback: "（这里写选后的反馈）" }] }); };
  const delChoice = (i, ci) => { const s = scenes[i]; setScene(i, { ...s, choices: s.choices.filter((_, j) => j !== ci) }); };
  const setMsgText = (i, mi, v) => { const s = scenes[i]; setScene(i, { ...s, messages: s.messages.map((m, j) => (j === mi ? { ...m, text: v } : m)) }); };
  const setReply = (i, mi, ri, v) => { const s = scenes[i]; setScene(i, { ...s, messages: s.messages.map((m, j) => (j === mi ? { ...m, replies: m.replies.map((r, k) => (k === ri ? v : r)) } : m)) }); };
  const setRound = (i, ri, p) => { const s = scenes[i]; setScene(i, { ...s, rounds: s.rounds.map((r, j) => (j === ri ? { ...r, ...p } : r)) }); };
  const setDim = (i, di, v) => { const s = scenes[i]; setScene(i, { ...s, dims: s.dims.map((d, j) => (j === di ? { ...d, label: v } : d)) }); };
  const setItem = (i, ii, v) => { const s = scenes[i]; setScene(i, { ...s, items: s.items.map((it, j) => (j === ii ? { ...it, label: v } : it)) }); };
  const setFb = (i, key, v) => { const s = scenes[i]; setScene(i, { ...s, fb: { ...(s.fb || { good: "", mid: "", bad: "" }), [key]: v } }); };

  function addScene() {
    const tpl = { id: "custom" + Date.now(), type: "choice", tag: "自定义", speaker: "甲方·某某", title: "新关卡标题",
      demand: "（在这里写甲方的需求）",
      choices: [ { text: "选项一", effects: { skill: 5, sanity: -3 }, feedback: "（这里写选后的反馈）" },
                 { text: "选项二", effects: { dignity: 5 }, feedback: "（这里写选后的反馈）" } ] };
    onChange({ ...content, pool: [...content.pool, tpl] });
    setOpenIdx(content.pool.length); setMsg("已新增一关，记得改文字");
  }
  function delScene(i) {
    if (isBoss(i) || content.pool.length <= 1) return;
    onChange({ ...content, pool: content.pool.filter((_, j) => j !== i) });
    setOpenIdx(0);
  }
  function doImport() {
    try {
      const c = JSON.parse(importText);
      if (!c || !Array.isArray(c.pool) || !c.boss) throw new Error();
      onChange(c); setIo(null); setImportText(""); setMsg("导入成功！");
    } catch (e) { setMsg("导入失败：JSON 格式有误"); }
  }
  function copyExport() {
    try { navigator.clipboard.writeText(JSON.stringify(content, null, 2)); setMsg("已复制到剪贴板"); }
    catch (e) { setMsg("请在下方框里手动全选复制"); }
  }

  function fields(s, i) {
    const common = (<>
      {eLbl("说话的人（甲方/老板…）")}{eInput(s.speaker, (v) => patch(i, { speaker: v }))}
      {eLbl("关卡标题")}{eInput(s.title, (v) => patch(i, { title: v }))}
      {eLbl("甲方需求 / 场景描述")}{eArea(s.demand, (v) => patch(i, { demand: v }))}
    </>);
    if (s.type === "choice") return (<>{common}
      {s.context !== undefined && <>{eLbl("场景补充（context）")}{eArea(s.context, (v) => patch(i, { context: v }))}</>}
      {s.choices.map((c, ci) => (
        <div key={ci} className="rounded-lg p-2 mt-2" style={{ border: "1px solid #20242f", background: "#12151f" }}>
          {eLbl(`选项 ${ci + 1} 文字`)}{eInput(c.text, (v) => setChoice(i, ci, { text: v }))}
          {c.example !== undefined && <>{eLbl("示例样稿（example）")}{eArea(c.example, (v) => setChoice(i, ci, { example: v }))}</>}
          {eLbl("选后反馈")}{eArea(c.feedback, (v) => setChoice(i, ci, { feedback: v }))}
          {s.choices.length > 2 && <button onClick={() => delChoice(i, ci)} className="text-xs mt-1" style={{ color: "#fb7185" }}>删除此选项</button>}
        </div>
      ))}
      <button onClick={() => addChoice(i)} className="text-xs mt-2" style={{ color: "#a3e635" }}>+ 加一个选项</button>
    </>);
    if (s.type === "choice_retry") return (<>{common}
      {eLbl("原句（被嫌弃的那句）")}{eArea(s.source, (v) => patch(i, { source: v }))}
      {s.choices.map((c, ci) => (
        <div key={ci} className="rounded-lg p-2 mt-2" style={{ border: "1px solid #20242f", background: "#12151f" }}>
          {eLbl(`第 ${ci + 1} 版文字`)}{eInput(c.text, (v) => setChoice(i, ci, { text: v }))}
          {eLbl("Robert 的否定")}{eArea(c.feedback, (v) => setChoice(i, ci, { feedback: v }))}
        </div>
      ))}
      {eLbl("三版全错 · 最终反馈")}{eArea(s.finalFeedback, (v) => patch(i, { finalFeedback: v }))}
    </>);
    if (s.type === "resize") return (<>{common}
      {eLbl("海报主标题")}{eInput(s.posterTitle, (v) => patch(i, { posterTitle: v }))}
      {eLbl("反应·太小")}{eInput(s.bands?.tiny, (v) => patch(i, { bands: { ...s.bands, tiny: v } }))}
      {eLbl("反应·偏小")}{eInput(s.bands?.small, (v) => patch(i, { bands: { ...s.bands, small: v } }))}
      {eLbl("反应·中等")}{eInput(s.bands?.mid, (v) => patch(i, { bands: { ...s.bands, mid: v } }))}
      {eLbl("反应·刚好（过）")}{eInput(s.bands?.good, (v) => patch(i, { bands: { ...s.bands, good: v } }))}
      {eLbl("反应·过大")}{eInput(s.bands?.huge, (v) => patch(i, { bands: { ...s.bands, huge: v } }))}
      {eLbl("通过结算")}{eArea(s.winFb, (v) => patch(i, { winFb: v }))}
      {eLbl("过度放大结算")}{eArea(s.costFb, (v) => patch(i, { costFb: v }))}
      {eLbl("坚持原样结算")}{eArea(s.holdFb, (v) => patch(i, { holdFb: v }))}
    </>);
    if (s.type === "keyword_mix") return (<>{common}
      {eLbl("原始文案（被硬塞 AI 的那段）")}{eArea(s.source, (v) => patch(i, { source: v }))}
      {eLbl("可选热词")}
      {s.words.map((w, wi) => (<div key={wi} className="flex gap-1 mb-1">{eInput(w, (v) => setArr(i, "words", wi, v))}<button onClick={() => delArr(i, "words", wi)} style={{ color: "#fb7185" }}>×</button></div>))}
      <button onClick={() => addArr(i, "words", "新热词")} className="text-xs" style={{ color: "#a3e635" }}>+ 加一个热词</button>
    </>);
    if (s.type === "social_panic") return (<>{common}
      {eLbl("危险笔记（要藏的发疯实录）")}
      {(s.dangerous || []).map((d, di) => (<div key={di} className="flex gap-1 mb-1">{eInput(d, (v) => setArr(i, "dangerous", di, v))}<button onClick={() => delArr(i, "dangerous", di)} style={{ color: "#fb7185" }}>×</button></div>))}
      <button onClick={() => addArr(i, "dangerous", "新的发疯笔记")} className="text-xs" style={{ color: "#a3e635" }}>+ 加一条危险笔记</button>
      {eLbl("安全笔记（生活向，不用藏）")}
      {(s.safe || []).map((d, di) => (<div key={di} className="flex gap-1 mb-1">{eInput(d, (v) => setArr(i, "safe", di, v))}<button onClick={() => delArr(i, "safe", di)} style={{ color: "#fb7185" }}>×</button></div>))}
      <button onClick={() => addArr(i, "safe", "新的安全笔记")} className="text-xs" style={{ color: "#a3e635" }}>+ 加一条安全笔记</button>
      {eLbl("全藏好（成功）")}{eArea(s.winFb, (v) => patch(i, { winFb: v }))}
      {eLbl("漏藏了（失败，用 {leaked} 代表漏的那篇）")}{eArea(s.loseFb, (v) => patch(i, { loseFb: v }))}
      {eLbl("先互关后清理")}{eArea(s.followFb, (v) => patch(i, { followFb: v }))}
      {eLbl("战术性拖延")}{eArea(s.stallFb, (v) => patch(i, { stallFb: v }))}
      {eLbl("结算金句")}{eArea(s.closer, (v) => patch(i, { closer: v }))}
    </>);
    if (s.type === "swatch") return (<>{common}
      {eLbl("甲方挑剔台词（一句一行）")}
      {s.rejects.map((r, ri) => (<div key={ri} className="flex gap-1 mb-1">{eInput(r, (v) => setArr(i, "rejects", ri, v))}<button onClick={() => delArr(i, "rejects", ri)} style={{ color: "#fb7185" }}>×</button></div>))}
      <button onClick={() => addArr(i, "rejects", "（新台词）")} className="text-xs" style={{ color: "#a3e635" }}>+ 加一句</button>
      {eLbl("选对时台词")}{eInput(s.okMsg, (v) => patch(i, { okMsg: v }))}
      {eLbl("放弃时台词")}{eInput(s.giveupMsg, (v) => patch(i, { giveupMsg: v }))}
    </>);
    if (s.type === "barrage") return (<>{common}
      {s.messages.map((m, mi) => (
        <div key={mi} className="rounded-lg p-2 mt-2" style={{ border: "1px solid #20242f", background: "#12151f" }}>
          {eLbl(`第 ${mi + 1} 条消息`)}{eInput(m.text, (v) => setMsgText(i, mi, v))}
          <div className="flex gap-1">{m.replies.map((r, ri) => <div key={ri} className="flex-1">{eInput(r, (v) => setReply(i, mi, ri, v), "回复" + (ri + 1))}</div>)}</div>
        </div>
      ))}
    </>);
    if (s.type === "clicker") return (<>{common}
      {eLbl("甲方批注（每改一版蹦一条）")}
      {s.notes.map((n, ni) => (<div key={ni} className="flex gap-1 mb-1">{eInput(n, (v) => setArr(i, "notes", ni, v))}<button onClick={() => delArr(i, "notes", ni)} style={{ color: "#fb7185" }}>×</button></div>))}
      <button onClick={() => addArr(i, "notes", "（新批注）")} className="text-xs" style={{ color: "#a3e635" }}>+ 加一条</button>
    </>);
    if (s.type === "blitz") return (<>{common}
      {s.rounds.map((r, ri) => (
        <div key={ri} className="rounded-lg p-2 mt-2" style={{ border: "1px solid #20242f", background: "#12151f" }}>
          {eLbl(`第 ${ri + 1} 弹·甲方说`)}{eInput(r.prompt, (v) => setRound(i, ri, { prompt: v }))}
          <div className="flex gap-1">
            <div className="flex-1">{eInput(r.left.label, (v) => setRound(i, ri, { left: { ...r.left, label: v } }), "左选项")}</div>
            <div className="flex-1">{eInput(r.right.label, (v) => setRound(i, ri, { right: { ...r.right, label: v } }), "右选项")}</div>
          </div>
        </div>
      ))}
    </>);
    if (s.type === "slider") return (<>{common}
      {eLbl("四个分配维度的名字")}
      {s.dims.map((d, di) => <div key={di} className="mb-1">{eInput(d.label, (v) => setDim(i, di, v))}</div>)}
    </>);
    if (s.type === "drag") return (<>{common}
      {eLbl("可拖动的元素名字")}
      {s.items.map((it, ii) => <div key={ii} className="mb-1">{eInput(it.label, (v) => setItem(i, ii, v))}</div>)}
      {eLbl("排对了的台词")}{eArea(s.fb?.good, (v) => setFb(i, "good", v))}
      {eLbl("排得一般的台词")}{eArea(s.fb?.mid, (v) => setFb(i, "mid", v))}
      {eLbl("排错了的台词")}{eArea(s.fb?.bad, (v) => setFb(i, "bad", v))}
    </>);
    return common;
  }

  return (
    <div className="pop">
      <div className="flex items-center justify-between mb-3">
        <div className="text-xl font-bold disp" style={{ color: "#a3e635" }}>✏️ 改文字模式</div>
        <button onClick={onPlay} className="text-sm px-3 py-1.5 rounded-lg font-bold disp tracking-wide" style={{ background: "#e63946", color: "#fff" }}>▶ 试玩</button>
      </div>
      <div className="text-xs mb-3 leading-relaxed" style={{ color: "#7c8597" }}>
        直接改每关的台词，自动保存（下次打开还在）。加减分数值、颜色这类，可用「导出」拿到 JSON 改完再「导入」。
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        <button onClick={addScene} className="text-xs px-2.5 py-1.5 rounded-lg" style={{ background: "#1a2410", border: "1px solid #3f5a18", color: "#a3e635" }}>➕ 新增一关</button>
        <button onClick={() => { setIo("export"); setMsg(""); }} className="text-xs px-2.5 py-1.5 rounded-lg" style={{ background: "#1b1f2b", border: "1px solid #2a2f3d", color: "#67e8f9" }}>⬆ 导出 JSON</button>
        <button onClick={() => { setIo("import"); setMsg(""); }} className="text-xs px-2.5 py-1.5 rounded-lg" style={{ background: "#1b1f2b", border: "1px solid #2a2f3d", color: "#67e8f9" }}>⬇ 导入 JSON</button>
        <button onClick={() => { onReset(); setMsg("已恢复默认文案"); }} className="text-xs px-2.5 py-1.5 rounded-lg" style={{ background: "#1b1f2b", border: "1px solid #4a1f24", color: "#fb7185" }}>↺ 恢复默认</button>
      </div>
      {msg && <div className="text-xs mb-3" style={{ color: "#a3e635" }}>{msg}</div>}

      {io === "export" && (
        <div className="mb-3">
          <button onClick={copyExport} className="text-xs mb-1 px-2 py-1 rounded" style={{ background: "#1b1f2b", color: "#67e8f9", border: "1px solid #2a2f3d" }}>复制</button>
          <textarea readOnly value={JSON.stringify(content, null, 2)} rows={6} className="w-full rounded-lg px-2.5 py-1.5 text-xs" style={{ background: "#0f1320", border: "1px solid #2a2f3d", color: "#cdd3df" }} />
        </div>
      )}
      {io === "import" && (
        <div className="mb-3">
          <textarea value={importText} onChange={(e) => setImportText(e.target.value)} placeholder="把之前导出的 JSON 粘贴到这里" rows={6} className="w-full rounded-lg px-2.5 py-1.5 text-xs mb-1" style={{ background: "#0f1320", border: "1px solid #2a2f3d", color: "#cdd3df" }} />
          <button onClick={doImport} className="text-xs px-3 py-1.5 rounded-lg font-bold" style={{ background: "#67e8f9", color: "#0c2730" }}>确认导入</button>
        </div>
      )}

      <div className="space-y-1.5">
        {scenes.map((s, i) => (
          <div key={s.id} className="rounded-xl overflow-hidden" style={{ background: "#151823", border: "1px solid #20242f" }}>
            <button onClick={() => setOpenIdx(openIdx === i ? -1 : i)} className="w-full flex items-center gap-2 px-3 py-2.5 text-left">
              <span className="text-xs disp px-1.5 py-0.5 rounded" style={{ background: isBoss(i) ? "#3a1f24" : "#1b1f2b", color: isBoss(i) ? "#fda4af" : "#7c8597" }}>{isBoss(i) ? "BOSS" : s.tag}</span>
              <span className="text-sm flex-1 truncate" style={{ color: "#e7e9ee" }}>{s.title}</span>
              <span className="text-xs" style={{ color: "#5a5f6d" }}>{openIdx === i ? "收起" : "编辑"}</span>
            </button>
            {openIdx === i && (
              <div className="px-3 pb-3" style={{ borderTop: "1px solid #20242f" }}>
                {fields(s, i)}
                {!isBoss(i) && <button onClick={() => delScene(i)} className="text-xs mt-3" style={{ color: "#fb7185" }}>🗑 删除这一关</button>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Ending({ ending, stats, level, onRestart, maxCombo = 0, eventsSeen = [], path = [] }) {
  const ach = [];
  if (stats.dignity >= 70) ach.push("🦴 硬骨头");
  if (stats.money >= 70) ach.push("💰 钞能力");
  if (stats.skill >= 60) ach.push("📈 卷王");
  if (stats.sanity >= 70) ach.push("🧘 心如止水");
  if (maxCombo >= 4) ach.push("⚡ 连击王");
  if (eventsSeen.length >= 3) ach.push("🎲 阅人无数");
  if (ach.length === 0) ach.push("🫠 平平无奇的一天");
  return (
    <div className="rounded-2xl overflow-hidden pop" style={{ background: "#151823", border: `1px solid ${ending.tone}55` }}>
      <div className="px-5 py-6 text-center" style={{ background: "#1b1f2b" }}>
        <div className="text-xs disp tracking-widest mb-2" style={{ color: "#7c8597" }}>结局 · ENDING</div>
        <div className="text-2xl font-bold disp" style={{ color: ending.tone }}>{ending.title}</div>
      </div>
      <div className="p-6">
        <p className="leading-relaxed text-sm mb-5" style={{ color: "#cdd3df" }}>{ending.body}</p>
        <div className="grid grid-cols-4 gap-2 mb-4">
          {Object.entries(STAT_META).map(([k, m]) => (
            <div key={k} className="text-center rounded-lg py-2" style={{ background: "#0f1320" }}>
              <div className="text-xs" style={{ color: "#7c8597" }}>{m.label}</div>
              <div className="text-lg font-bold disp" style={{ color: m.color }}>{stats[k]}</div>
            </div>
          ))}
        </div>

        <div className="text-xs mb-1.5" style={{ color: "#7c8597" }}>本局成就</div>
        <div className="flex flex-wrap gap-2 mb-4">
          {ach.map((a, i) => (
            <span key={i} className="text-xs px-2.5 py-1 rounded-full disp font-bold" style={{ background: "#12151f", border: "1px solid #2a2f3d", color: "#a3e635" }}>{a}</span>
          ))}
        </div>

        <div className="text-xs mb-1.5" style={{ color: "#7c8597" }}>走过的关卡</div>
        <div className="flex flex-wrap gap-1.5 mb-4">
          {path.map((t, i) => (
            <span key={i} className="text-xs px-2 py-0.5 rounded" style={{ background: "#0f1320", color: "#9aa3b2", border: "1px solid #20242f" }}>{t}</span>
          ))}
        </div>

        <div className="flex justify-between text-sm mb-5" style={{ color: "#9aa3b2" }}>
          <span>最终称号：<span className="font-bold" style={{ color: "#a3e635" }}>{level.name}</span></span>
          <span>最高连击：<span className="font-bold disp" style={{ color: "#fbbf24" }}>×{maxCombo}</span></span>
        </div>
        <button onClick={onRestart} className="w-full rounded-xl py-3 font-bold disp tracking-widest flex items-center justify-center gap-2 transition-opacity hover:opacity-90" style={{ background: "#e63946", color: "#fff" }}>
          <RotateCcw size={16} /> 再来一局（重新抽关）
        </button>
      </div>
    </div>
  );
}
