// textarea-caret-position 알고리즘 구현
// 참고: https://github.com/component/textarea-caret-position

interface CaretCoordinates {
  top: number;
  left: number;
  height: number;
}

// textarea 또는 input 요소의 캐럿 위치 좌표를 계산
export function getCaretCoordinates(element: HTMLTextAreaElement | HTMLInputElement, position: number): CaretCoordinates {
  // 디버깅용 div 생성
  const debug = false;
  
  // mirror div 생성
  const div = document.createElement('div');
  const id = 'textarea-caret-position-mirror-div';
  div.id = id;
  
  const style = window.getComputedStyle(element);
  const isInput = element.nodeName === 'INPUT';
  
  // 기본 스타일 속성들
  const properties = [
    'direction',  // RTL support
    'boxSizing',
    'width',  // on Chrome and IE, exclude the scrollbar, so the mirror div wraps exactly as the textarea does
    'height',
    'overflowX',
    'overflowY',  // copy the scrollbar for IE
    
    'borderTopWidth',
    'borderRightWidth',
    'borderBottomWidth',
    'borderLeftWidth',
    'borderStyle',
    
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    
    // https://developer.mozilla.org/en-US/docs/Web/CSS/font
    'fontStyle',
    'fontVariant',
    'fontWeight',
    'fontStretch',
    'fontSize',
    'fontSizeAdjust',
    'lineHeight',
    'fontFamily',
    
    'textAlign',
    'textTransform',
    'textIndent',
    'textDecoration',  // might not make a difference, but better be safe
    
    'letterSpacing',
    'wordSpacing',
    
    'tabSize',
    'MozTabSize'
  ];
  
  const isBrowser = (typeof window !== 'undefined');
  const isFirefox = (isBrowser && (window as any).mozInnerScreenX != null);
  
  // 스타일 복사
  properties.forEach(function (prop) {
    if (isInput && prop === 'lineHeight') {
      // Special case for <input>s because text is rendered centered and line height may be != height
      if (style.boxSizing === "border-box") {
        const height = parseInt(style.height);
        const outerHeight =
          parseInt(style.paddingTop) +
          parseInt(style.paddingBottom) +
          parseInt(style.borderTopWidth) +
          parseInt(style.borderBottomWidth);
        const targetHeight = outerHeight + parseInt(style.lineHeight);
        if (height > targetHeight) {
          div.style.lineHeight = height - outerHeight + "px";
        } else if (height === targetHeight) {
          div.style.lineHeight = style.lineHeight;
        } else {
          div.style.lineHeight = '0';
        }
      } else {
        div.style.lineHeight = style.height;
      }
    } else {
      (div.style as any)[prop] = (style as any)[prop];
    }
  });
  
  if (isFirefox) {
    // Firefox lies about the overflow property for textareas: https://bugzilla.mozilla.org/show_bug.cgi?id=984275
    if (element.scrollHeight > parseInt(style.height))
      div.style.overflowY = 'scroll';
  } else {
    div.style.overflow = 'hidden';  // for Chrome to not render a scrollbar; IE keeps overflowY = 'scroll'
  }
  
  div.style.whiteSpace = 'pre-wrap';
  if (!isInput)
    div.style.wordWrap = 'break-word';  // only for textarea-s
  
  // position off-screen
  div.style.position = 'absolute';  // required to return coordinates properly
  if (!debug)
    div.style.visibility = 'hidden';  // not 'display: none' because we want rendering
  
  // transfer the element's text to the div
  const textContent = element.value.substring(0, position);
  
  if (isInput) {
    div.textContent = textContent.replace(/\s/g, '\u00a0');
  } else {
    div.textContent = textContent;
  }
  
  const span = document.createElement('span');
  // Wrapping must be replicated *exactly*, including when a long word gets
  // onto the next line, with whitespace at the end of the line before (#7).
  // The  *only* reliable way to do that is to copy the *entire* rest of the
  // textarea's content into the <span> created at the caret position.
  // For inputs, just '.' would be enough, but no need to bother.
  span.textContent = element.value.substring(position) || '.';  // || because a completely empty faux span doesn't render at all
  div.appendChild(span);
  
  document.body.appendChild(div);
  
  const coordinates = {
    top: span.offsetTop + parseInt(style.borderTopWidth),
    left: span.offsetLeft + parseInt(style.borderLeftWidth),
    height: parseInt(style.lineHeight)
  };
  
  if (debug) {
    span.style.backgroundColor = '#aaa';
  } else {
    document.body.removeChild(div);
  }
  
  return coordinates;
}