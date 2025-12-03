import { describe, it, expect } from 'vitest';

// 測試用的 scanText 函數
function scanText(
  text: string,
  rules: { id: string; name: string; pattern: string }[]
): { matches: { ruleId: string; ruleName: string; value: string }[]; totalMatches: number } {
  const matches: { ruleId: string; ruleName: string; value: string }[] = [];

  for (const rule of rules) {
    try {
      const regex = new RegExp(rule.pattern, 'g');
      let match: RegExpExecArray | null;

      while ((match = regex.exec(text)) !== null) {
        matches.push({
          ruleId: rule.id,
          ruleName: rule.name,
          value: match[0],
        });
      }
    } catch (error) {
      // 忽略無效正則表達式
    }
  }

  return {
    matches,
    totalMatches: matches.length,
  };
}

describe('個資掃描器', () => {
  const defaultRules = [
    {
      id: 'id-card',
      name: '身分證字號',
      pattern: '[A-Z][12]\\d{8}',
    },
    {
      id: 'mobile-phone',
      name: '手機號碼',
      pattern: '09\\d{2}[-\\s]?\\d{3}[-\\s]?\\d{3}',
    },
    {
      id: 'landline',
      name: '電話號碼（市話）',
      pattern: '\\(?0[2-9]\\)?[-\\s]?\\d{3,4}[-\\s]?\\d{4}',
    },
    {
      id: 'credit-card',
      name: '信用卡號',
      pattern: '\\d{4}[-\\s]?\\d{4}[-\\s]?\\d{4}[-\\s]?\\d{4}',
    },
    {
      id: 'email',
      name: '電子郵件',
      pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
    },
  ];

  it('應該偵測身分證字號', () => {
    const text = '客戶身分證字號為 A123456789，請妥善保管。';
    const result = scanText(text, defaultRules);

    expect(result.totalMatches).toBe(1);
    expect(result.matches[0].ruleName).toBe('身分證字號');
    expect(result.matches[0].value).toBe('A123456789');
  });

  it('應該偵測手機號碼', () => {
    const text = '聯絡電話：0912-345-678 或 0987654321';
    const result = scanText(text, defaultRules);

    expect(result.totalMatches).toBeGreaterThanOrEqual(2);
    expect(result.matches.some(m => m.ruleName === '手機號碼')).toBe(true);
  });

  it('應該偵測市話', () => {
    const text = '公司電話：02-2345-6789，分機 123';
    const result = scanText(text, defaultRules);

    expect(result.totalMatches).toBeGreaterThanOrEqual(1);
    expect(result.matches.some(m => m.ruleName === '電話號碼（市話）')).toBe(true);
  });

  it('應該偵測信用卡號', () => {
    const text = '信用卡號：4532-1234-5678-9012';
    const result = scanText(text, defaultRules);

    expect(result.totalMatches).toBe(1);
    expect(result.matches[0].ruleName).toBe('信用卡號');
  });

  it('應該偵測電子郵件', () => {
    const text = '請聯絡 test@example.com 或 info@company.com.tw';
    const result = scanText(text, defaultRules);

    expect(result.totalMatches).toBe(2);
    expect(result.matches.every(m => m.ruleName === '電子郵件')).toBe(true);
  });

  it('應該偵測多種個資', () => {
    const text = `
      客戶資料：
      姓名：王小明
      身分證：B234567890
      手機：0912-345-678
      電郵：wang@test.com
    `;
    const result = scanText(text, defaultRules);

    expect(result.totalMatches).toBe(3);
    expect(result.matches.map(m => m.ruleName).sort()).toEqual([
      '手機號碼',
      '身分證字號',
      '電子郵件',
    ]);
  });

  it('空文字應回傳零結果', () => {
    const result = scanText('', defaultRules);
    expect(result.totalMatches).toBe(0);
  });

  it('無匹配內容應回傳零結果', () => {
    const text = '這是一段普通的文字，沒有任何個人資料。';
    const result = scanText(text, defaultRules);
    expect(result.totalMatches).toBe(0);
  });
});
