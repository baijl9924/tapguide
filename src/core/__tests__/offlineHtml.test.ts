import { describe, expect, it } from 'vitest';
import { generateOfflineHtml } from '../offlineHtml';
import { CURRENT_SCHEMA_VERSION, type Tutorial } from '../types';
import { BUILTIN_TEMPLATES } from '../../data/templates';

describe('offlineHtml single-file exporter', () => {
  it('generates a complete standalone HTML5 document for built-in templates', () => {
    const html = generateOfflineHtml(BUILTIN_TEMPLATES[0]);
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<html lang="zh-CN">');
    expect(html).toContain('教妈妈关掉自动续费');
    expect(html).toContain('开始练习（带声音）');
    expect(html).toContain('先看一遍怎么点');
    expect(html).toContain('speechSynthesis');
    expect(html).toContain('./screens/autopay-01.jpg');
  });

  it('contains zero external CDN script or stylesheet dependencies (100% offline)', () => {
    const html = generateOfflineHtml(BUILTIN_TEMPLATES[1]);
    expect(html).not.toMatch(/<script[^>]+src=/i);
    expect(html).not.toMatch(/<link[^>]+href=["']https?:/i);
  });

  it('lets the parent report "我学会了" back to the child from the offline file too', () => {
    const html = generateOfflineHtml(BUILTIN_TEMPLATES[2]);
    expect(html).toContain('id="btn-tell"');
    expect(html).toContain('告诉孩子：我学会了');
    expect(html).toContain('execCommand');
    // still no network dependencies introduced by the share button
    expect(html).not.toMatch(/fetch\(|XMLHttpRequest/);
  });

  it('escapes HTML tags in title and subtitle to prevent XSS injection', () => {
    const malicious: Tutorial = {
      id: 'xss-1',
      version: CURRENT_SCHEMA_VERSION,
      title: '测试<img src=x onerror=alert(1)>标题',
      subtitle: '副标题"引号"&符号',
      createdAt: Date.now(),
      steps: [
        {
          id: 's1',
          imageId: 'i1',
          target: { x: 0.5, y: 0.5, r: 0.1 },
          text: '点这里',
        },
      ],
    };
    const html = generateOfflineHtml(malicious);
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('&quot;引号&quot;&amp;符号');
    expect(html).not.toContain('<img src=x onerror=alert(1)>');
  });

  it('safely escapes </script> inside step instructions so embedded JSON never breaks', () => {
    const tricky: Tutorial = {
      id: 'script-break',
      version: CURRENT_SCHEMA_VERSION,
      title: '测试脚本转义',
      createdAt: Date.now(),
      steps: [
        {
          id: 's1',
          imageId: 'i1',
          target: { x: 0.5, y: 0.5, r: 0.1 },
          text: '点</script><script>alert(1)</script>按钮',
        },
      ],
    };
    const html = generateOfflineHtml(tricky);
    // Only the real closing </script> at the end of the page should appear
    const closingTags = html.match(/<\/script>/gi) ?? [];
    expect(closingTags).toHaveLength(1);
    expect(html).toContain('\\u003c/script\\u003e');
  });

  it('embeds child recorded dialect audio DataURL when provided', () => {
    const withVoice: Tutorial = {
      id: 'voice-1',
      version: CURRENT_SCHEMA_VERSION,
      title: '方言测试',
      createdAt: Date.now(),
      steps: [
        {
          id: 's1',
          imageId: 'i1',
          target: { x: 0.5, y: 0.5, r: 0.1 },
          text: '点右下角',
          audioDataUrl: 'data:audio/webm;base64,AAAA',
        },
      ],
    };
    const html = generateOfflineHtml(withVoice);
    expect(html).toContain('data:audio/webm;base64,AAAA');
  });

  it('includes SVG spotlight mask and blind mastery mode inside single-file offline export', () => {
    const html = generateOfflineHtml(BUILTIN_TEMPLATES[0]);
    expect(html).toContain('renderSpotlight');
    expect(html).toContain('盲练巩固考核');
    expect(html).toContain('关掉红圈，盲练一遍巩固！');
  });
});
