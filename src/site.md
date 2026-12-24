---
defaultLang: en

# Languages in the language menu, each written in its own language
languages:
  en: English
  th: ไทย
  zh: 中文

# Browser tab title. A language left out falls back to English.
title: { en: "Wiputdanai's Me" }

ui:
  swipe: { en: Swipe, th: เลื่อนลง, zh: 上滑 }
  language: { en: Change language, th: เปลี่ยนภาษา, zh: 切换语言 }
  website: { en: Visit my website, th: เข้าเว็บไซต์, zh: 访问我的网站 }
  copied: { en: Link copied, th: คัดลอกลิงก์แล้ว, zh: 链接已复制 }

links:
  - id: about
    label: { en: Know me more, th: รู้จักเรามากขึ้น, zh: 进一步了解我 }
  - id: articles
    label: { en: Read my articles, th: อ่านบทความ, zh: 阅读我的文章 }
  - id: photobook
    label: { en: View my photobook, th: ดูสมุดภาพ, zh: 查看我的影集 }
  # Logo-only button: no label, just an accessible name
  - id: crewt
    name: crew-t.com

contact:
  - id: vcard
    label: { en: Add me to your contact, th: เพิ่มในรายชื่อติดต่อ, zh: 添加到通讯录 }
  - id: phone
  - id: email
  - id: share
    label: { en: Share my profile, th: แชร์โปรไฟล์, zh: 分享我的主页 }

# Share sheet, shown when the browser has no share sheet of its own.
# Order here is the order on screen; brand names stay the same in every language.
share:
  - id: line
    name: LINE
  - id: facebook
    name: Facebook
  - id: x
    name: X
  - id: whatsapp
    name: WhatsApp
  - id: email
    label: { en: Email, th: อีเมล, zh: 电子邮件 }
  - id: copy
    label: { en: Copy link, th: คัดลอกลิงก์, zh: 复制链接 }

# Accessible names for the icon-only social buttons
social:
  instagram: Instagram
  x: X
  youtube: YouTube
  threads: Threads
  linkedin: LinkedIn
  github: GitHub

order:
  default: [links, social, contact]
  linkedin: [links, contact, social]
  github: [links, contact, social]
---
