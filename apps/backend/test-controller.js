try {
  console.log('Testing simple controller...');
  const simpleController = require('./test-simple-controller');
  console.log('Simple controller:', simpleController);
  console.log('testMethod:', simpleController.testMethod);
  console.log('typeof testMethod:', typeof simpleController.testMethod);
} catch (error) {
  console.error('Error testing simple controller:', error);
}