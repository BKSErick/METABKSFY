import rootConfig from "../../eslint.config.js";

export default [
    ...rootConfig,
    {
        rules: {
            "react/react-in-jsx-scope": "off",
            "react/prop-types": "off",
        },
    },
];
