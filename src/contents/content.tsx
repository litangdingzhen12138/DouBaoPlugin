import type { PlasmoCSConfig } from "plasmo"

interface Message {
  id: string
  content: string
  timestamp: number
  element?: Element
}

// 消息缓存，按对话顺序排列
const messageCache: Message[] = []
const messageIdSet = new Set<string>()

// 将 DOM 中发现的消息按对话顺序插入缓存
function appendToCache(visibleMessages: Message[]) {
  if (visibleMessages.length === 0) return

  // 新会话检测：可见消息与缓存零重叠 → 清空缓存
  const visibleIds = new Set(visibleMessages.map((m) => m.id))
  const hasOverlap = messageCache.some((m) => visibleIds.has(m.id))
  if (messageCache.length > 0 && !hasOverlap) {
    console.log("检测到新会话，清空缓存")
    messageCache.length = 0
    messageIdSet.clear()
  }

  // 分离已知消息和新消息
  const newMessages = visibleMessages.filter((m) => !messageIdSet.has(m.id))
  if (newMessages.length === 0) {
    // 无新消息，仅更新已有消息的 element 引用
    for (const msg of visibleMessages) {
      const cached = messageCache.find((m) => m.id === msg.id)
      if (cached) cached.element = msg.element
    }
    return
  }

  // 将新消息按 DOM 顺序插入缓存的正确位置
  // 策略：用可见消息中已知的缓存消息作为锚点，确定新消息的插入位置
  for (const newMsg of newMessages) {
    // 在可见列表中，找到此新消息之前最近的已缓存消息
    const newIdx = visibleMessages.indexOf(newMsg)
    let insertAfter = -1 // 插入到 cache[insertAfter] 之后

    for (let i = newIdx - 1; i >= 0; i--) {
      const cacheIdx = messageCache.findIndex(
        (m) => m.id === visibleMessages[i].id
      )
      if (cacheIdx !== -1) {
        insertAfter = cacheIdx
        break
      }
    }

    if (insertAfter !== -1) {
      // 插入到锚点之后
      messageCache.splice(insertAfter + 1, 0, newMsg)
    } else {
      // 未找到前向锚点，查找后向锚点
      let insertBefore = messageCache.length
      for (let i = newIdx + 1; i < visibleMessages.length; i++) {
        const cacheIdx = messageCache.findIndex(
          (m) => m.id === visibleMessages[i].id
        )
        if (cacheIdx !== -1) {
          insertBefore = cacheIdx
          break
        }
      }
      messageCache.splice(insertBefore, 0, newMsg)
    }

    messageIdSet.add(newMsg.id)
  }

  console.log(
    `缓存新增 ${newMessages.length} 条消息，共 ${messageCache.length} 条`
  )
}

// 创建浮悬框组件
function createFloatingDirectory() {
  // 检查是否已经存在浮悬框
  const existingContainer = document.getElementById("chatbox-directory")
  if (existingContainer) {
    // 如果浮悬框已存在但被隐藏，显示它
    if (existingContainer.style.display === "none") {
      existingContainer.style.display = "block"
      console.log("重新显示浮悬框")
    } else {
      console.log("浮悬框已存在且可见")
    }
    return
  }

  console.log("开始创建浮悬框")

  // 创建浮悬框容器
  const container = document.createElement("div")
  container.id = "chatbox-directory"
  container.style.cssText = `
    position: fixed;
    right: 20px;
    top: 50%;
    transform: translateY(-50%);
    width: 300px;
    max-height: 500px;
    background: #f2f1ed;
    border: 1px solid #d2d0d1;
    border-radius: 8px;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    z-index: 9999;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  `

  // 创建标题栏
  const header = document.createElement("div")
  header.style.cssText = `
    padding: 12px 16px;
    background: #f2f1ed;
    border-bottom: 1px solid rgba(210, 208, 209, 0.3);
    font-weight: 600;
    font-size: 14px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    cursor: move;
    color: #020001;
  `
  // 创建标题文本
  const titleText = document.createElement("span")
  titleText.id = "chatbox-directory-title"
  titleText.textContent = "豆包对话目录"
  header.appendChild(titleText)

  // 创建关闭按钮
  const closeButton = document.createElement("button")
  closeButton.style.cssText = `
    background: #020000;
    border: none;
    cursor: pointer;
    font-size: 16px;
    color: #ffffff;
    padding: 4px;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
  `
  closeButton.textContent = "×"
  closeButton.addEventListener("click", () => {
    container.style.display = "none"
    console.log("关闭浮悬框")
    // 显示重新打开按钮
    showOpenButton()
  })
  header.appendChild(closeButton)

  // 创建内容区域
  const content = document.createElement("div")
  content.id = "chatbox-directory-content"
  content.style.cssText = `
    padding: 12px;
    max-height: 420px;
    overflow-y: auto;
    background: #f2f1ed;
    scrollbar-color: #888 #f1f1f1;
  `

  // 创建刷新按钮
  const refreshButton = document.createElement("button")
  refreshButton.style.cssText = `
    width: 100%;
    padding: 8px 12px;
    background: #020000;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
    margin-top: 8px;
    color: #ffffff;
  `
  refreshButton.textContent = "刷新对话目录"
  refreshButton.addEventListener("click", () => {
    console.log("点击刷新按钮")
    updateDirectory()
  })

  // 组装浮悬框
  container.appendChild(header)
  container.appendChild(content)
  container.appendChild(refreshButton)

  // 添加到页面
  document.body.appendChild(container)
  console.log("浮悬框已添加到页面")

  // 初始加载对话目录
  console.log("初始加载对话目录")
  updateDirectory()

  // 添加拖动功能
  makeDraggable(container, header)

  // 隐藏重新打开按钮
  hideOpenButton()
}

// 创建重新打开按钮
function createOpenButton() {
  // 检查是否已经存在重新打开按钮
  if (document.getElementById("chatbox-open-button")) {
    return
  }

  // 创建重新打开按钮
  const openButton = document.createElement("button")
  openButton.id = "chatbox-open-button"
  openButton.style.cssText = `
    position: fixed;
    right: 20px;
    top: 50%;
    transform: translateY(-50%);
    width: 40px;
    height: 40px;
    background: #020000;
    border: none;
    border-radius: 50%;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    z-index: 9998;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
    font-size: 16px;
    transition: all 0.2s;
  `
  openButton.textContent = "📋"
  openButton.title = "打开对话目录"

  // 添加点击事件
  openButton.addEventListener("click", () => {
    createFloatingDirectory()
  })

  // 添加到页面
  document.body.appendChild(openButton)
  console.log("创建重新打开按钮")
}

// 显示重新打开按钮
function showOpenButton() {
  // 确保按钮已创建
  createOpenButton()

  // 显示按钮
  const openButton = document.getElementById("chatbox-open-button")
  if (openButton) {
    openButton.style.display = "flex"
    console.log("显示重新打开按钮")
  }
}

// 隐藏重新打开按钮
function hideOpenButton() {
  const openButton = document.getElementById("chatbox-open-button")
  if (openButton) {
    openButton.style.display = "none"
    console.log("隐藏重新打开按钮")
  }
}

// 添加拖动功能
function makeDraggable(element: HTMLElement, handle: HTMLElement) {
  let pos1 = 0,
    pos2 = 0,
    pos3 = 0,
    pos4 = 0

  handle.onmousedown = dragMouseDown

  function dragMouseDown(e: MouseEvent) {
    e = e || window.event
    e.preventDefault()
    // 获取鼠标点击位置
    pos3 = e.clientX
    pos4 = e.clientY

    // 第一次拖拽时，确保元素使用left和top定位
    if (
      (element.style.right || element.style.transform) &&
      !element.style.left
    ) {
      const rect = element.getBoundingClientRect()
      // 转换为left和top定位
      element.style.left = rect.left - window.pageXOffset + "px"
      element.style.top = rect.top - window.pageYOffset + "px"
      // 清除right和transform
      element.style.right = ""
      element.style.transform = "none"
    }

    document.onmouseup = closeDragElement
    // 移动鼠标时触发
    document.onmousemove = elementDrag
  }

  function elementDrag(e: MouseEvent) {
    e = e || window.event
    e.preventDefault()
    // 计算新位置
    pos1 = pos3 - e.clientX
    pos2 = pos4 - e.clientY
    pos3 = e.clientX
    pos4 = e.clientY

    // 设置新位置
    const currentTop = parseInt(element.style.top) || 0
    const currentLeft = parseInt(element.style.left) || 0
    element.style.top = currentTop - pos2 + "px"
    element.style.left = currentLeft - pos1 + "px"
    // 确保使用left和top定位
    element.style.right = ""
    element.style.transform = "none"
  }

  function closeDragElement() {
    // 停止移动
    document.onmouseup = null
    document.onmousemove = null
  }
}

// 节流函数
function throttle<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let lastCall = 0
  return (...args: Parameters<T>) => {
    const now = Date.now()
    if (now - lastCall >= delay) {
      lastCall = now
      func(...args)
    }
  }
}

// 更新目录内容
function updateDirectory() {
  const contentElement = document.querySelector("#chatbox-directory-content")
  if (!contentElement) return

  // 先从 DOM 提取新消息并追加到缓存
  const newMessages = extractUserMessages()
  appendToCache(newMessages)

  // 用缓存渲染，传入滚动容器引用以保持位置
  renderDirectory(contentElement as HTMLElement, messageCache)
}

// 渲染目录内容
function renderDirectory(contentElement: HTMLElement, messages: Message[]) {
  // 更新标题显示消息数量
  const titleEl = document.getElementById("chatbox-directory-title")
  if (titleEl) {
    titleEl.textContent =
      messages.length > 0 ? `豆包对话目录 (${messages.length})` : "豆包对话目录"
  }

  // 保持滚动位置
  const scrollTop = contentElement.scrollTop
  const wasAtBottom =
    contentElement.scrollTop + contentElement.clientHeight >=
    contentElement.scrollHeight - 10

  contentElement.innerHTML = ""

  if (messages.length === 0) {
    const emptyMessage = document.createElement("div")
    emptyMessage.style.cssText = `
      padding: 20px;
      text-align: center;
      color: #d2d0d1;
      font-size: 14px;
      background: #ffffff;
      border-radius: 4px;
    `
    emptyMessage.textContent = "未检测到对话记录"
    contentElement.appendChild(emptyMessage)
    return
  }

  // 创建消息列表
  const messageList = document.createElement("div")
  messageList.style.cssText = `
    display: flex;
    flex-direction: column;
    gap: 6px;
  `

  messages.forEach((message, index) => {
    const messageItem = document.createElement("button")
    messageItem.style.cssText = `
      text-align: left;
      padding: 8px 10px;
      background: #ffffff;
      border-radius: 4px;
      cursor: pointer;
      font-size: 13px;
      transition: all 0.2s;
      border: none;
      width: 100%;
      display: block;
    `
    messageItem.addEventListener("mouseenter", () => {
      if (!messageItem.classList.contains("selected-message-item")) {
        messageItem.style.background = "#f9fafb"
      }
    })
    messageItem.addEventListener("mouseleave", () => {
      if (!messageItem.classList.contains("selected-message-item")) {
        messageItem.style.background = "#ffffff"
      }
    })
    messageItem.addEventListener("click", () => {
      // 移除之前选中项的高亮
      const prevSelected = messageList.querySelector(".selected-message-item")
      if (prevSelected) {
        prevSelected.classList.remove("selected-message-item")
        ;(prevSelected as HTMLElement).style.background = "#ffffff"
      }

      // 添加当前选中项的高亮
      messageItem.classList.add("selected-message-item")
      messageItem.style.background = "#f2f7fa"

      // 滚动到对应的消息
      scrollToMessage(message)
    })

    // 创建消息内容
    const messageContent = document.createElement("div")
    messageContent.style.cssText = `
      font-weight: 500;
      margin-bottom: 2px;
      line-height: 1.3;
      color: #020001;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    `
    messageContent.textContent = `Q${index + 1}: ${
      message.content.length > 35
        ? message.content.substring(0, 35) + "..."
        : message.content
    }`

    // 组装消息项
    messageItem.appendChild(messageContent)
    messageList.appendChild(messageItem)
  })

  contentElement.appendChild(messageList)

  // 恢复滚动位置
  if (wasAtBottom) {
    contentElement.scrollTop = contentElement.scrollHeight
  } else {
    contentElement.scrollTop = scrollTop
  }
}

// 提取用户消息
function extractUserMessages(): Message[] {
  const messages: Message[] = []

  console.log("开始提取用户消息")

  // 豆包页面的消息容器选择器（使用 data-message-id 属性）
  const messageContainers = document.querySelectorAll("[data-message-id]")

  console.log("找到消息容器数量:", messageContainers.length)

  messageContainers.forEach((container, index) => {
    // 检查是否是用户发送的消息（通过消息气泡背景色 class 判断）
    const bubble = container.querySelector(
      ".bg-g-send-msg-bubble-bg, .bg-g-receive-msg-bubble-bg"
    )

    if (bubble && bubble.classList.contains("bg-g-send-msg-bubble-bg")) {
      console.log("找到用户消息:", index)

      // 直接从气泡元素提取文本内容
      const content = bubble.textContent?.trim() || ""

      if (content) {
        console.log("提取到用户消息内容:", content.substring(0, 50) + "...")
        messages.push({
          id: container.getAttribute("data-message-id") || `message-${index}`,
          content,
          timestamp: Date.now() - messages.length * 1000,
          element: container
        })
      }
    }
  })

  console.log("提取完成，共找到用户消息:", messages.length, "条")
  return messages
}

// 滚动到指定消息（支持虚拟滚动场景下的逐级跳转）
function scrollToMessage(message: Message, retries = 0) {
  if (retries === 0) console.log("滚动到消息:", message.id)

  // 尝试在当前 DOM 中查找目标元素
  let element = message.element
  if (!element || !element.isConnected) {
    const cached = messageCache.find((m) => m.id === message.id)
    element = cached?.element
    if (!element || !element.isConnected) {
      element = document.querySelector(`[data-message-id="${message.id}"]`)
      if (cached && element) cached.element = element
    }
  }

  // 找到目标元素，直接滚动并高亮
  if (element && element.isConnected) {
    element.scrollIntoView({ behavior: "smooth", block: "center" })
    highlightElement(element as HTMLElement)
    return
  }

  // 目标元素不在 DOM 中（豆包虚拟滚动），使用跳板策略
  if (retries >= 5) {
    console.log("已达最大重试次数，目标消息可能不在缓存中")
    return
  }

  const targetIndex = messageCache.indexOf(message)
  if (targetIndex === -1) return

  // 在缓存中查找最近的、当前已渲染在 DOM 中的消息作为跳板
  let nearest: Element | null = null
  let nearestDist = Infinity

  for (let i = 0; i < messageCache.length; i++) {
    const cached = messageCache[i]
    if (!cached.element?.isConnected) continue
    const dist = Math.abs(i - targetIndex)
    if (dist < nearestDist && dist > 0) {
      nearestDist = dist
      nearest = cached.element
    }
  }

  if (nearest) {
    // 滚动到跳板消息（触发豆包加载该区域的消息）
    nearest.scrollIntoView({ behavior: "smooth", block: "center" })
    // 等待豆包渲染后重试查找目标
    setTimeout(() => scrollToMessage(message, retries + 1), 800)
  } else {
    console.log("未找到可用的跳板消息")
  }
}

// 高亮元素
function highlightElement(el: HTMLElement) {
  const prev = el.style.backgroundColor
  el.style.backgroundColor = "#fef3c7"
  setTimeout(() => {
    el.style.backgroundColor = prev
  }, 2000)
}

// 监听页面变化，自动更新目录
let observer: MutationObserver
let scrollListenerAttached = false
let lastUrl = location.href

// 开始观察对话内容变化
function startObserving() {
  console.log("开始观察对话内容变化")

  // 查找消息列表容器（第一个 data-message-id 元素的可滚动父级）
  const firstMsg = document.querySelector("[data-message-id]")
  let scrollContainer: Element | null = null

  if (firstMsg) {
    // 向上查找第一个可滚动的父容器
    let parent = firstMsg.parentElement
    while (parent && parent !== document.body) {
      const style = window.getComputedStyle(parent)
      const overflowY = style.overflowY
      if (
        (overflowY === "auto" || overflowY === "scroll") &&
        parent.scrollHeight > parent.clientHeight
      ) {
        scrollContainer = parent
        break
      }
      parent = parent.parentElement
    }
  }

  // 监听滚动事件，触发目录更新（豆包懒加载消息时需要）
  if (scrollContainer && !scrollListenerAttached) {
    scrollListenerAttached = true
    scrollContainer.addEventListener(
      "scroll",
      throttle(() => {
        setTimeout(() => updateDirectory(), 300)
      }, 500)
    )
    console.log("已添加滚动监听")
  }

  // 监听 DOM 变化
  const watchTarget = scrollContainer || firstMsg?.parentElement || document.body
  console.log("监听容器:", watchTarget)

  observer = new MutationObserver(
    throttle((mutations) => {
      let hasNewContent = false
      mutations.forEach((mutation) => {
        if (mutation.addedNodes.length > 0) {
          hasNewContent = true
        }
      })

      if (hasNewContent) {
        console.log("检测到新内容，准备更新目录")
        setTimeout(() => {
          updateDirectory()
        }, 300)
      }
    }, 500)
  )

  observer.observe(watchTarget, {
    childList: true,
    subtree: true
  })

  // 监听 URL 变化（会话切换时清空缓存）
  setInterval(() => {
    if (location.href !== lastUrl) {
      console.log("URL 变化:", lastUrl, "→", location.href)
      lastUrl = location.href
      messageCache.length = 0
      messageIdSet.clear()
      setTimeout(() => updateDirectory(), 500)
    }
  }, 1000)

  console.log("开始观察对话内容变化")
}

// 监听页面加载完成
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    console.log("DOM加载完成，创建浮悬框")
    createFloatingDirectory()
    startObserving()
  })
} else {
  console.log("DOM已加载，创建浮悬框")
  createFloatingDirectory()
  startObserving()
}

export const config: PlasmoCSConfig = {
  matches: ["https://www.doubao.com/*"]
}

export default function Content() {
  return null
}
