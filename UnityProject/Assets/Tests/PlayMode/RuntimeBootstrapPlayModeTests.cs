using System.Collections;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.TestTools;

namespace FourthClause.Tests
{
    public sealed class RuntimeBootstrapPlayModeTests
    {
        [UnityTest]
        public IEnumerator MainSceneLoadsRuntimeBootstrapObject()
        {
            SceneManager.LoadScene("Main", LoadSceneMode.Single);
            yield return null;

            var runtimeRoot = GameObject.Find("FOURTH CLAUSE Runtime");
            Assert.That(runtimeRoot, Is.Not.Null,
                "Main scene should contain the runtime bootstrap GameObject.");
            Assert.That(runtimeRoot.activeInHierarchy, Is.True,
                "Runtime bootstrap GameObject should be active after scene load.");
        }
    }
}
