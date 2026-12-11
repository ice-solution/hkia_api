/**
 * 確保 sessions.referenceNo 用 partial unique index，
 * 避免 start session 寫入 null / 缺欄位時撞 E11000。
 */
const ensureSessionIndexes = async (Session) => {
  const collection = Session.collection;

  try {
    const indexes = await collection.indexes();
    const existing = indexes.find((idx) => idx.name === 'referenceNo_1');
    const isPartialUnique =
      existing &&
      existing.unique === true &&
      existing.partialFilterExpression &&
      existing.partialFilterExpression.referenceNo &&
      existing.partialFilterExpression.referenceNo.$type === 'string';

    if (existing && !isPartialUnique) {
      await collection.dropIndex('referenceNo_1');
      console.log('Dropped legacy referenceNo_1 index');
    }

    if (!isPartialUnique) {
      await collection.createIndex(
        { referenceNo: 1 },
        {
          unique: true,
          name: 'referenceNo_1',
          partialFilterExpression: { referenceNo: { $type: 'string' } },
        }
      );
      console.log('Ensured partial unique index referenceNo_1');
    }
  } catch (error) {
    console.error('ensureSessionIndexes failed', error);
    throw error;
  }

  // 清理歷史 null，避免殘留
  await collection.updateMany(
    { referenceNo: { $type: 'null' } },
    { $unset: { referenceNo: '' } }
  );
};

module.exports = ensureSessionIndexes;
