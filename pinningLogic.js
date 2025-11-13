function getElementSelector(element) {
    if (element.id) {
        return '#' + element.id;
    }
    const path = [];
    // ... (保持 getElementSelector 函数代码不变) ...
    // ... (从 content.js 复制完整的 getElementSelector 函数代码) ...
    while (element.parentNode) {
        let selector = element.tagName.toLowerCase();
        
        if (element.className) {
            selector += '.' + element.className.trim().split(/\s+/).join('.');
        }

        let sib = element, nth = 1;
        while (sib = sib.previousElementSibling) {
            if (sib.tagName.toLowerCase() === element.tagName.toLowerCase()) {
                nth++;
            }
        }

        if (nth > 1) {
            selector += `:nth-of-type(${nth})`;
        }

        path.unshift(selector);
        element = element.parentNode;
    }
    return path.join(' > ');
}

/**
 * 获取选中文本所在元素的稳定定位信息。
 * (与 content.js 中的 getPinLocation 相同)
 * @returns {{selector: string, offset: number, textContent: string} | null}
 */
function getPinLocation() {
    const selection = window.getSelection();
    if (!selection.rangeCount) {
        return null;
    }

    const range = selection.getRangeAt(0);
    const container = range.startContainer; 
    const targetElement = container.nodeType === 3 ? container.parentNode : container;
    const offset = range.startOffset;
    const selector = getElementSelector(targetElement);

    if (selector) {
        return {
            selector: selector,
            offset: offset,
            textContent: targetElement.textContent.substring(offset, offset + 50)
        };
    }

    return null;
}

// 核心函数：执行定位并返回数据
(function() {
    const pinData = getPinLocation();
    
    // 返回数据给执行脚本的 Service Worker
    return pinData; 
})();