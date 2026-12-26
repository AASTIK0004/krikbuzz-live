let queue = Promise.resolve();

const withMatchLock = (task) => {
    const result = queue.then(task);

    // Keep the queue usable even if a task fails
    queue = result.catch(() => {});

    return result;
};

module.exports = { withMatchLock };