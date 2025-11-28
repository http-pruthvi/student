class TestController {
  static async testMethod(req, res) {
    res.json({ message: 'Test method working' });
  }
}

module.exports = new TestController();