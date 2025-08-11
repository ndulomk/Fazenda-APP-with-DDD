import express from 'express';
import { DatabaseConnection } from './src/infrastructure/database/sqlite.js';
import { BulkUserService } from './bulkUserService.js';

const app = express();
app.use(express.json());

app.post('/api/users/bulk', async (req, res) => {
  const { count = 10000, batchSize = 1000 } = req.body;

  if (!Number.isInteger(count) || count <= 0) {
    return res.status(400).json({ error: 'Count must be an integer between 1 and 50000' });
  }
  if (!Number.isInteger(batchSize) || batchSize <= 0 || batchSize > count) {
    return res.status(400).json({ error: 'Batch size must be an integer between 1 and count' });
  }

  try {
    await DatabaseConnection.initialize();
    const result = await BulkUserService.createBulkUsers(count, batchSize);
    res.status(200).json({
      message: 'Bulk user creation completed',
      created: result.created,
      errors: result.errors,
      duration: result.duration
    });
  } catch (error) {
    res.status(500).json({ error: `Failed to create users: ${error.message}` });
  } finally {
    await DatabaseConnection.close();
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});