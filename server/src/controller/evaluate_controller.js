module.exports = {
  async getEvaluatesInfo(evaluates) {
    const result = []
    for (const evaluate of evaluates) {
      const plain = evaluate.toJSON ? evaluate.toJSON() : { ...evaluate }
      if (plain.user && plain.user.name) {
        plain.userName = plain.user.name
      } else if (evaluate.getUser) {
        const creator = await evaluate.getUser()
        plain.userName = creator ? creator.name : "未知"
      }
      delete plain.user
      result.push(plain)
    }
    return result
  }
}
