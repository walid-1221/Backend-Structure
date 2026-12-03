import { Router } from 'express';
import { getHelloWorld } from '../controllers/hello.controller.ts';
import {
  generateJwtToken,
  getProtectedProfile,
} from '../controllers/auth.controller.ts';
import { createPostBody } from '../controllers/post.controller.ts';
import {
  getProjectStructure,
  getServerSourceFile,
} from '../controllers/structure.controller.ts';
import { authenticateToken } from '../middlewares/auth.middleware.ts';
import { sendSuccess } from '../utils/response.util.ts';

const apiRouter = Router();

// Requirement 2: GET API returning "Hello World"
apiRouter.get('/hello', getHelloWorld);

// Requirement 3: GET API generating and returning a JSON Web Token
apiRouter.get('/token', generateJwtToken);

// Requirement 1 (Auth Middleware demo): Protected GET route verified by JWT middleware
apiRouter.get('/protected', authenticateToken, getProtectedProfile);

// Requirement 4: POST API returning "I am post body"
apiRouter.post('/post', createPostBody);
apiRouter.post('/post-body', createPostBody);

// Backend structure & live request log inspector endpoints
apiRouter.get('/structure', getProjectStructure);
apiRouter.get('/structure/file', getServerSourceFile);

apiRouter.get('/health', (_req, res) => {
  sendSuccess(res, 200, {
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
  });
});

export { apiRouter };
