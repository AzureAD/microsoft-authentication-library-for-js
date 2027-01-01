/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

module.exports = {
    // Jest runs CommonJS; production builds keep their own NodeNext settings.
    tsconfig: {
        module: "CommonJS",
        moduleResolution: "node",
    },
};
